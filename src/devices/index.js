// -----------------------------------------------------------------------------
// Devices: one alarm panel and one device per zone (opening or motion sensor).
//
// External ids are forever: the panel is `ness-panel` / `main` (a Ness panel
// has no serial number, and the host can change), a zone is `ness-zone` / its
// number on the panel.
// -----------------------------------------------------------------------------

import { DEVICE_FEATURE_CATEGORIES, DEVICE_FEATURE_TYPES } from '@gladysassistant/integration-sdk';
import { MODE, isArmed } from '../ness/panel.js';

const PANEL_ID = 'main';

export const PANEL_FEATURE = { ARMED_AWAY: 'armed-away', ARMED_HOME: 'armed-home', ALARM: 'alarm' };
const ZONE_FEATURE = 'open';

export const panelIds = (gladys) => gladys.externalIds('ness-panel', PANEL_ID);
export const zoneIds = (gladys, zone) => gladys.externalIds('ness-zone', String(zone));

const binary = (name, externalId, category, readOnly) => ({
  name,
  external_id: externalId,
  category,
  type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
  min: 0,
  max: 1,
  read_only: readOnly,
  has_feedback: true,
  keep_history: true,
});

export function buildPanelDevice(gladys) {
  const ids = panelIds(gladys);
  return {
    name: 'Ness alarm panel',
    external_id: ids.device,
    features: [
      binary(
        'Armed (away)',
        ids.feature(PANEL_FEATURE.ARMED_AWAY),
        DEVICE_FEATURE_CATEGORIES.SWITCH,
        false,
      ),
      binary(
        'Armed (home)',
        ids.feature(PANEL_FEATURE.ARMED_HOME),
        DEVICE_FEATURE_CATEGORIES.SWITCH,
        false,
      ),
      {
        ...binary(
          'Alarm triggered',
          ids.feature(PANEL_FEATURE.ALARM),
          DEVICE_FEATURE_CATEGORIES.SIREN,
          true,
        ),
        type: DEVICE_FEATURE_TYPES.SIREN.BINARY,
      },
    ],
  };
}

export function buildZoneDevice(gladys, zone, config) {
  const ids = zoneIds(gladys, zone);
  const motion = config.motionZoneList.includes(zone);
  return {
    name: `Ness zone ${zone}`,
    external_id: ids.device,
    features: [
      {
        name: motion ? 'Motion' : 'Opening',
        external_id: ids.feature(ZONE_FEATURE),
        category: motion
          ? DEVICE_FEATURE_CATEGORIES.MOTION_SENSOR
          : DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
        min: 0,
        max: 1,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

export function buildDiscoveredDevices(gladys, config) {
  const devices = [buildPanelDevice(gladys)];
  for (let zone = 1; zone <= config.zones; zone += 1) {
    devices.push(buildZoneDevice(gladys, zone, config));
  }
  return devices;
}

/** Feature values of the panel device for an arming mode. */
export function panelValues(mode, triggered) {
  return {
    [PANEL_FEATURE.ARMED_AWAY]: isArmed(mode) && mode !== MODE.ARMED_HOME ? 1 : 0,
    [PANEL_FEATURE.ARMED_HOME]: mode === MODE.ARMED_HOME ? 1 : 0,
    [PANEL_FEATURE.ALARM]: triggered ? 1 : 0,
  };
}

export const zoneFeatureId = (gladys, zone) => zoneIds(gladys, zone).feature(ZONE_FEATURE);

/**
 * Run a command on a panel feature: on arms (away or home), off disarms.
 */
export async function handleSetValue(gladys, controller, feature, value) {
  const ids = panelIds(gladys);
  if (feature.external_id === ids.feature(PANEL_FEATURE.ARMED_AWAY)) {
    return controller.setArming(value ? 'away' : 'disarmed');
  }
  if (feature.external_id === ids.feature(PANEL_FEATURE.ARMED_HOME)) {
    return controller.setArming(value ? 'home' : 'disarmed');
  }
  throw new Error(`Feature ${feature.external_id} is read-only`);
}
