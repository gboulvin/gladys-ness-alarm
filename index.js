// -----------------------------------------------------------------------------
// Entry point of the Ness Alarm integration. SDK wiring only: handlers are
// registered BEFORE connect(); the logic lives in src/.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { ACTIONS } from './src/actions.js';
import { normalizeConfig } from './src/config.js';
import { createController } from './src/controller.js';
import { buildDiscoveredDevices, handleSetValue } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

let config = normalizeConfig();
// The widget shows the panel state: nudge it whenever that state changes.
const controller = createController(gladys, { onChange: () => refreshWidgets(gladys) });

gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// Arming from a device feature: the panel answers with an event, which
// publishes the new state (no optimistic state).
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await handleSetValue(gladys, controller, feature, value);
});

for (const [key, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(key, () => handler(gladys, { controller }));
}

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, controller }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, controller }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, controller }),
  );
}

async function applyConfig(raw) {
  config = normalizeConfig(raw);
  // Idempotent upsert by external_id: also follows a changed zone count.
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  controller.start(config);
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  await applyConfig(newConfig);
});

gladys.on('connected', async () => {
  try {
    await applyConfig(await gladys.getConfig());
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  controller.stop();
});

logger.info('Starting the Ness Alarm integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
