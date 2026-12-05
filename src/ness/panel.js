// -----------------------------------------------------------------------------
// Panel state machine: turns decoded packets into state changes. Pure (no
// I/O), so the whole behaviour is testable without a socket.
// -----------------------------------------------------------------------------

import { COMMAND, EVENT_TYPE, decodeEvent, decodePacket, decodeZoneMask } from './protocol.js';

// Arming modes. `unknown` until the panel reports one (it only tells on change).
export const MODE = {
  UNKNOWN: 'unknown',
  DISARMED: 'disarmed',
  ARMING: 'arming',
  PENDING: 'pending',
  ARMED_AWAY: 'armed_away',
  ARMED_HOME: 'armed_home',
  ARMED_DAY: 'armed_day',
  ARMED_NIGHT: 'armed_night',
  ARMED_VACATION: 'armed_vacation',
  ARMED_HIGHEST: 'armed_highest',
};

const ARMED_BY_EVENT = {
  [EVENT_TYPE.ARMED_AWAY]: MODE.ARMED_AWAY,
  [EVENT_TYPE.ARMED_HOME]: MODE.ARMED_HOME,
  [EVENT_TYPE.ARMED_DAY]: MODE.ARMED_DAY,
  [EVENT_TYPE.ARMED_NIGHT]: MODE.ARMED_NIGHT,
  [EVENT_TYPE.ARMED_VACATION]: MODE.ARMED_VACATION,
  [EVENT_TYPE.ARMED_HIGHEST]: MODE.ARMED_HIGHEST,
};

export const isArmed = (mode) => Object.values(ARMED_BY_EVENT).includes(mode);

export function createPanel(maxZones) {
  const state = {
    mode: MODE.UNKNOWN,
    triggered: false,
    lastAlarmZone: null,
    openZones: new Set(),
  };

  const inRange = (zone) => zone >= 1 && zone <= maxZones;

  function setMode(changes, mode) {
    if (mode !== state.mode) {
      changes.push({ kind: 'mode', mode, previous: state.mode });
      state.mode = mode;
    }
  }

  function setZone(changes, zone, open) {
    if (!inRange(zone) || state.openZones.has(zone) === open) {
      return;
    }
    if (open) {
      state.openZones.add(zone);
    } else {
      state.openZones.delete(zone);
    }
    changes.push({ kind: 'zone', zone, open });
  }

  function applyEvent({ type, zone }, changes) {
    if (type === EVENT_TYPE.UNSEALED) return setZone(changes, zone, true);
    if (type === EVENT_TYPE.SEALED) return setZone(changes, zone, false);
    if (type === EVENT_TYPE.ALARM) {
      state.lastAlarmZone = zone;
      if (!state.triggered) {
        state.triggered = true;
        changes.push({ kind: 'alarm', triggered: true, zone });
      }
      return undefined;
    }
    if (type === EVENT_TYPE.EXIT_DELAY_START) return setMode(changes, MODE.ARMING);
    if (type === EVENT_TYPE.ENTRY_DELAY_START) return setMode(changes, MODE.PENDING);
    if (type === EVENT_TYPE.DISARMED) {
      setMode(changes, MODE.DISARMED);
      if (state.triggered) {
        state.triggered = false;
        changes.push({ kind: 'alarm', triggered: false, zone: state.lastAlarmZone });
      }
      return undefined;
    }
    if (ARMED_BY_EVENT[type]) return setMode(changes, ARMED_BY_EVENT[type]);
    // ALARM_RESTORE, delay ends and the rest need no state.
    return undefined;
  }

  return {
    state,
    /**
     * Feed one line from the panel.
     * @returns {Array} the state changes it caused (possibly none)
     */
    handleLine(line) {
      const packet = decodePacket(line);
      if (!packet) return [];
      const changes = [];
      if (packet.command === COMMAND.EVENT) {
        const event = decodeEvent(packet.data);
        if (event) applyEvent(event, changes);
      } else if (packet.command === COMMAND.STATUS_ANSWER) {
        const unsealed = decodeZoneMask(packet.data);
        if (unsealed) {
          for (let zone = 1; zone <= maxZones; zone += 1) {
            setZone(changes, zone, unsealed.includes(zone));
          }
        }
      }
      return changes;
    },
  };
}
