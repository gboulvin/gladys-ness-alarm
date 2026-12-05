// -----------------------------------------------------------------------------
// Dashboard widget: alarm status and shortcuts. Declarative content (no HTML),
// rendered by the Gladys core. Buttons declare their params here: the handler
// never receives user input.
// -----------------------------------------------------------------------------

import {
  createLogger,
  WIDGET_BUTTON_STYLES,
  WIDGET_COLORS,
} from '@gladysassistant/integration-sdk';
import { MODE, isArmed } from './ness/panel.js';

const logger = createLogger({ name: 'widgets' });

export const ALARM_STATUS_WIDGET = 'alarm_status';

const ACTION = { ARM_AWAY: 'arm_away', ARM_HOME: 'arm_home', DISARM: 'disarm', PANIC: 'panic' };

const MODE_TEXT = {
  [MODE.UNKNOWN]: {
    en: 'Unknown',
    fr: 'Inconnu',
    de: 'Unbekannt',
    es: 'Desconocido',
  },
  [MODE.DISARMED]: { en: 'Disarmed', fr: 'Désarmée', de: 'Unscharf', es: 'Desarmada' },
  [MODE.ARMING]: { en: 'Arming', fr: 'Armement', de: 'Wird scharf', es: 'Armando' },
  [MODE.PENDING]: {
    en: 'Entry delay',
    fr: "Délai d'entrée",
    de: 'Eingangsverzögerung',
    es: 'Retardo de entrada',
  },
  armed: { en: 'Armed', fr: 'Armée', de: 'Scharf', es: 'Armada' },
};

function modeStatus(mode) {
  if (isArmed(mode)) return { value: MODE_TEXT.armed, color: WIDGET_COLORS.SUCCESS };
  if (mode === MODE.DISARMED) return { value: MODE_TEXT[mode], color: WIDGET_COLORS.NEUTRAL };
  if (mode === MODE.UNKNOWN) return { value: MODE_TEXT[mode], color: WIDGET_COLORS.NEUTRAL };
  return { value: MODE_TEXT[mode], color: WIDGET_COLORS.WARNING };
}

export const WIDGETS = {
  [ALARM_STATUS_WIDGET]: {
    async get(gladys, { controller }) {
      logger.debug(`onWidgetGet <- ${ALARM_STATUS_WIDGET}`);
      const state = controller.state ?? {
        mode: MODE.UNKNOWN,
        triggered: false,
        openZones: new Set(),
      };
      const connected = controller.connected;
      return {
        // Computed rows follow the panel: the controller nudges on every change.
        ttl_seconds: 60,
        components: [
          {
            type: 'status',
            items: [
              {
                label: { en: 'Panel', fr: 'Centrale', de: 'Zentrale', es: 'Central' },
                icon: 'wifi',
                value: connected
                  ? { en: 'Connected', fr: 'Connectée', de: 'Verbunden', es: 'Conectada' }
                  : {
                      en: 'Unreachable',
                      fr: 'Injoignable',
                      de: 'Nicht erreichbar',
                      es: 'Inaccesible',
                    },
                color: connected ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              },
              {
                label: { en: 'Arming', fr: 'Armement', de: 'Scharfschaltung', es: 'Armado' },
                icon: 'shield',
                ...modeStatus(state.mode),
              },
              {
                label: { en: 'Alarm', fr: 'Alarme', de: 'Alarm', es: 'Alarma' },
                icon: 'bell',
                value: state.triggered
                  ? { en: 'Triggered', fr: 'Déclenchée', de: 'Ausgelöst', es: 'Activada' }
                  : { en: 'Quiet', fr: 'Calme', de: 'Ruhig', es: 'En calma' },
                color: state.triggered ? WIDGET_COLORS.DANGER : WIDGET_COLORS.SUCCESS,
              },
              {
                label: {
                  en: 'Open zones',
                  fr: 'Zones ouvertes',
                  de: 'Offene Zonen',
                  es: 'Zonas abiertas',
                },
                icon: 'door-open',
                value: String(state.openZones.size),
                color: state.openZones.size > 0 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Arm (away)',
              fr: 'Armer (absent)',
              de: 'Scharf (abwesend)',
              es: 'Armar (ausente)',
            },
            icon: 'lock',
            style: WIDGET_BUTTON_STYLES.PRIMARY,
            action: { key: ACTION.ARM_AWAY },
          },
          {
            type: 'button',
            label: {
              en: 'Arm (home)',
              fr: 'Armer (présent)',
              de: 'Scharf (zuhause)',
              es: 'Armar (en casa)',
            },
            icon: 'home',
            style: WIDGET_BUTTON_STYLES.SECONDARY,
            action: { key: ACTION.ARM_HOME },
          },
          {
            type: 'button',
            label: { en: 'Disarm', fr: 'Désarmer', de: 'Unscharf schalten', es: 'Desarmar' },
            icon: 'unlock',
            style: WIDGET_BUTTON_STYLES.SECONDARY,
            action: { key: ACTION.DISARM },
          },
          {
            type: 'button',
            label: { en: 'Panic', fr: 'Panique', de: 'Panik', es: 'Pánico' },
            icon: 'alert-triangle',
            style: WIDGET_BUTTON_STYLES.DANGER,
            action: { key: ACTION.PANIC },
          },
        ],
      };
    },

    async action(gladys, { actionKey, controller }) {
      logger.info(`onWidgetAction <- ${ALARM_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTION.ARM_AWAY) await controller.setArming('away');
      else if (actionKey === ACTION.ARM_HOME) await controller.setArming('home');
      else if (actionKey === ACTION.DISARM) await controller.setArming('disarmed');
      else if (actionKey === ACTION.PANIC) await controller.panic();
      else throw new Error(`Unknown widget action: ${actionKey}`);
      return {
        en: 'Command sent to the panel.',
        fr: 'Commande envoyée à la centrale.',
        de: 'Befehl an die Zentrale gesendet.',
        es: 'Comando enviado a la central.',
      };
    },
  },
};

/** Ask the core to re-pull every widget now (fire-and-forget, rate-limited). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
