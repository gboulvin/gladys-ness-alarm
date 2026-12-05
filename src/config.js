// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of the manifest. This module provides the defaults (they
// MUST stay consistent with the manifest ones) and normalizes the received
// object so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

export const MAX_ZONES = 32;

export const DEFAULT_CONFIG = {
  host: '',
  port: 4999,
  code: '',
  zones: 8,
  motion_zones: '',
};

/** "3, 4;9" -> [3, 4, 9], only valid zone numbers. */
export function parseZoneList(text, maxZones = MAX_ZONES) {
  const zones = String(text ?? '')
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number);
  return [...new Set(zones.filter((n) => Number.isInteger(n) && n >= 1 && n <= maxZones))];
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const zones = Math.trunc(Number(raw.zones ?? DEFAULT_CONFIG.zones));
  const port = Math.trunc(Number(raw.port ?? DEFAULT_CONFIG.port));
  const maxZones = Number.isFinite(zones) && zones >= 1 ? Math.min(zones, MAX_ZONES) : 8;
  return {
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    port: Number.isFinite(port) && port >= 1 && port <= 65535 ? port : DEFAULT_CONFIG.port,
    code: String(raw.code ?? DEFAULT_CONFIG.code).trim(),
    zones: maxZones,
    motion_zones: String(raw.motion_zones ?? DEFAULT_CONFIG.motion_zones),
    motionZoneList: parseZoneList(raw.motion_zones, maxZones),
  };
}
