// -----------------------------------------------------------------------------
// Ness D8x/D16x ASCII protocol: pure functions, no I/O.
//
// The panel talks over a serial port or an IP232 bridge (a TCP socket). Two
// directions:
//   - commands typed like on the keypad, as plain text: `A1234E` (arm away),
//     `H1234E` (arm home), `1234E` (disarm), `P1234E` (panic), `S00E` (zone
//     status request), each followed by CR LF;
//   - packets sent by the panel, one hex-encoded line each:
//     start(2) address(2) length(2) command(2) data [timestamp(12)] checksum(2).
//     Command 0x61 carries an event (type, zone, area), command 0x60 the answer
//     to a status request.
//
// The layout follows the public Ness ASCII protocol description, as used by the
// Home Assistant `nessclient` library. It has not been run against a real panel
// here: the decoder is deliberately tolerant (it never throws, and a checksum
// mismatch is reported, not fatal).
// -----------------------------------------------------------------------------

export const COMMAND = { STATUS_ANSWER: 0x60, EVENT: 0x61 };

export const EVENT_TYPE = {
  UNSEALED: 0x00,
  SEALED: 0x01,
  ALARM: 0x02,
  ALARM_RESTORE: 0x03,
  ENTRY_DELAY_START: 0x20,
  ENTRY_DELAY_END: 0x21,
  EXIT_DELAY_START: 0x22,
  EXIT_DELAY_END: 0x23,
  ARMED_AWAY: 0x24,
  ARMED_HOME: 0x25,
  ARMED_DAY: 0x26,
  ARMED_NIGHT: 0x27,
  ARMED_VACATION: 0x28,
  ARMED_HIGHEST: 0x2e,
  DISARMED: 0x2f,
};

// Status request ids (`S<id>E`).
export const STATUS_REQUEST = { ZONES_UNSEALED: 0x00 };

const CODE_PATTERN = /^\d{4,6}$/;

/** A user code is 4 to 6 digits; anything else would corrupt the command. */
export function isValidCode(code) {
  return CODE_PATTERN.test(String(code ?? ''));
}

function withCode(prefix, code) {
  if (!isValidCode(code)) {
    throw new Error('Invalid user code: 4 to 6 digits expected');
  }
  return `${prefix}${code}E\r\n`;
}

export const encode = {
  armAway: (code) => withCode('A', code),
  armHome: (code) => withCode('H', code),
  disarm: (code) => withCode('', code),
  panic: (code) => withCode('P', code),
  status: (id) => `S${id.toString(16).padStart(2, '0').toUpperCase()}E\r\n`,
};

/**
 * Decode one line sent by the panel.
 * @returns {{ command: number, data: string, timestamped: boolean, checksumOk: boolean } | null}
 */
export function decodePacket(line) {
  const text = String(line ?? '').trim();
  // start + address + length + command + checksum: 10 hex characters minimum.
  if (text.length < 10 || text.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(text)) {
    return null;
  }
  const bytes = text.match(/../g).map((pair) => parseInt(pair, 16));
  const timestamped = (bytes[2] & 0x80) !== 0;
  const body = text.slice(8, -2);
  const data = timestamped ? body.slice(0, -12) : body;
  const checksumOk = bytes.reduce((sum, byte) => sum + byte, 0) % 256 === 0;
  return { command: bytes[3], data, timestamped, checksumOk };
}

/** Decode the data of an event packet: `type(2) zone(2) area(2)`. */
export function decodeEvent(data) {
  if (!/^[0-9a-fA-F]{6}/.test(data)) {
    return null;
  }
  return {
    type: parseInt(data.slice(0, 2), 16),
    zone: parseInt(data.slice(2, 4), 16),
    area: parseInt(data.slice(4, 6), 16),
  };
}

/**
 * Decode the answer to a zone status request: `id(2)` then a bit mask, 8
 * zones per byte, least significant bit first. Returns the numbers of the
 * zones whose bit is set (1-based), or null for another answer.
 */
export function decodeZoneMask(data, requestId = STATUS_REQUEST.ZONES_UNSEALED) {
  if (!/^[0-9a-fA-F]{4,}$/.test(data) || data.length % 2 !== 0) {
    return null;
  }
  if (parseInt(data.slice(0, 2), 16) !== requestId) {
    return null;
  }
  const zones = [];
  const mask = data.slice(2).match(/../g);
  mask.forEach((pair, byteIndex) => {
    const byte = parseInt(pair, 16);
    for (let bit = 0; bit < 8; bit += 1) {
      if (byte & (1 << bit)) {
        zones.push(byteIndex * 8 + bit + 1);
      }
    }
  });
  return zones;
}

/** Build a packet line the way the panel would (used by the tests). */
export function buildPacket(command, data, { address = 0, timestamp = '' } = {}) {
  const length = data.length / 2 + (timestamp ? 0x80 : 0);
  const hex = (n) => n.toString(16).padStart(2, '0');
  const head = `87${hex(address)}${hex(length)}${hex(command)}${data}${timestamp}`;
  const sum = head.match(/../g).reduce((total, pair) => total + parseInt(pair, 16), 0);
  return `${head}${hex((256 - (sum % 256)) % 256)}`;
}
