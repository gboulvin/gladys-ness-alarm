// -----------------------------------------------------------------------------
// Controller: glue between the panel link, the state machine and Gladys.
// It publishes device states and scene events, and runs the commands (scene
// actions, widget buttons, device features all reach the same methods).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { NessClient } from './ness/client.js';
import { MODE, createPanel } from './ness/panel.js';
import { STATUS_REQUEST, encode, isValidCode } from './ness/protocol.js';
import { panelIds, panelValues, zoneFeatureId, PANEL_FEATURE } from './devices/index.js';

const logger = createLogger({ name: 'controller' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const TRIGGER = {
  ALARM_TRIGGERED: 'alarm_triggered',
  ARMING_CHANGED: 'arming_changed',
  PANEL_CONNECTION: 'panel_connection',
};

export function createController(
  gladys,
  { createClient = (opts) => new NessClient(opts), onChange } = {},
) {
  let config = null;
  let client = null;
  let panel = null;

  const safe = (promise) => promise.catch((err) => logger.error('Publication failed', err));

  function publishPanel() {
    const { mode, triggered } = panel.state;
    const ids = panelIds(gladys);
    for (const [key, value] of Object.entries(panelValues(mode, triggered))) {
      // `unknown` publishes nothing: no fake "disarmed" before the panel says so.
      if (mode !== MODE.UNKNOWN || key === PANEL_FEATURE.ALARM) {
        safe(gladys.publishState(ids.feature(key), value));
      }
    }
  }

  function apply(changes) {
    for (const change of changes) {
      if (change.kind === 'zone') {
        safe(gladys.publishState(zoneFeatureId(gladys, change.zone), change.open ? 1 : 0));
      } else if (change.kind === 'mode') {
        publishPanel();
        // One scene event per TRANSITION, never per frame.
        safe(
          gladys.publishSceneEvent(TRIGGER.ARMING_CHANGED, {
            mode: change.mode,
            previous_mode: change.previous,
          }),
        );
      } else if (change.kind === 'alarm') {
        publishPanel();
        if (change.triggered) {
          safe(gladys.publishSceneEvent(TRIGGER.ALARM_TRIGGERED, { zone: change.zone ?? 0 }));
        }
      }
    }
    if (changes.length > 0) onChange?.();
  }

  function stop() {
    client?.stop();
    client?.removeAllListeners();
    client = null;
  }

  function start(newConfig) {
    stop();
    config = newConfig;
    panel = createPanel(config.zones);
    if (!config.host) {
      logger.warn('No panel host configured: waiting for the configuration');
      return;
    }
    client = createClient({ host: config.host, port: config.port });
    client.on('line', (line) => apply(panel.handleLine(line)));
    client.on('error', (err) => logger.warn(`Panel link error: ${err.message}`));
    client.on('connected', () => {
      logger.info('Connected to the alarm panel');
      safe(gladys.setConnectionStatus(true));
      safe(gladys.publishSceneEvent(TRIGGER.PANEL_CONNECTION, { status: 'connected' }));
      client
        .send(encode.status(STATUS_REQUEST.ZONES_UNSEALED))
        .catch((err) => logger.warn(err.message));
      onChange?.();
    });
    client.on('disconnected', () => {
      logger.warn('Disconnected from the alarm panel');
      safe(
        gladys.setConnectionStatus(false, {
          en: 'The alarm panel is unreachable.',
          fr: "La centrale d'alarme est injoignable.",
          de: 'Die Alarmzentrale ist nicht erreichbar.',
          es: 'La central de alarma no está accesible.',
        }),
      );
      safe(gladys.publishSceneEvent(TRIGGER.PANEL_CONNECTION, { status: 'disconnected' }));
      onChange?.();
    });
    client.start();
  }

  function requireCode() {
    if (!isValidCode(config?.code)) {
      throw new Error('Set the user code (4 to 6 digits) in the integration configuration');
    }
    return config.code;
  }

  async function send(text) {
    if (!client) throw new Error('No alarm panel configured');
    await client.send(text);
  }

  return {
    start,
    stop,
    get connected() {
      return Boolean(client?.connected);
    },
    get state() {
      return panel?.state ?? null;
    },
    /** `away` | `home` | `disarmed`. The new state arrives as a panel event. */
    async setArming(mode) {
      const code = requireCode();
      const text = { away: encode.armAway, home: encode.armHome, disarmed: encode.disarm }[mode];
      if (!text) throw new Error(`Unknown arming mode: ${mode}`);
      await send(text(code));
    },
    async panic() {
      await send(encode.panic(requireCode()));
    },
    async refresh() {
      await send(encode.status(STATUS_REQUEST.ZONES_UNSEALED));
    },
  };
}
