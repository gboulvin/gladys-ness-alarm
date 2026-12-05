import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COMMAND,
  EVENT_TYPE,
  buildPacket,
  decodeEvent,
  decodePacket,
  decodeZoneMask,
  encode,
  isValidCode,
} from '../src/ness/protocol.js';

test('commands are typed like on the keypad', () => {
  assert.equal(encode.armAway('1234'), 'A1234E\r\n');
  assert.equal(encode.armHome('1234'), 'H1234E\r\n');
  assert.equal(encode.disarm('123456'), '123456E\r\n');
  assert.equal(encode.panic('1234'), 'P1234E\r\n');
  assert.equal(encode.status(0), 'S00E\r\n');
});

test('a code that is not 4 to 6 digits never reaches the wire', () => {
  for (const bad of ['', '12', '1234567', '12a4', undefined, '12\r\nE']) {
    assert.equal(isValidCode(bad), false);
    assert.throws(() => encode.armAway(bad), /Invalid user code/);
  }
});

test('an event packet round-trips', () => {
  const line = buildPacket(COMMAND.EVENT, '020300');
  const packet = decodePacket(line);
  assert.equal(packet.command, COMMAND.EVENT);
  assert.equal(packet.checksumOk, true);
  assert.deepEqual(decodeEvent(packet.data), { type: EVENT_TYPE.ALARM, zone: 3, area: 0 });
});

test('a timestamped packet loses its timestamp', () => {
  const line = buildPacket(COMMAND.EVENT, '000100', { timestamp: '250131120000' });
  const packet = decodePacket(line);
  assert.equal(packet.timestamped, true);
  assert.equal(packet.data, '000100');
});

test('a bad checksum is reported, not fatal; garbage is ignored', () => {
  const line = buildPacket(COMMAND.EVENT, '000100').slice(0, -2) + '00';
  assert.equal(decodePacket(line).checksumOk, false);
  assert.equal(decodePacket('hello'), null);
  assert.equal(decodePacket(''), null);
  assert.equal(decodePacket(undefined), null);
  assert.equal(decodeEvent('zz'), null);
});

test('the zone mask is read 8 zones per byte, lowest bit first', () => {
  assert.deepEqual(decodeZoneMask('0005'), [1, 3]);
  assert.deepEqual(decodeZoneMask('000501'), [1, 3, 9]);
  assert.deepEqual(decodeZoneMask('000080'), [16]);
  assert.deepEqual(decodeZoneMask('000000'), []);
  assert.equal(decodeZoneMask('1400'), null, 'another request id');
  assert.equal(decodeZoneMask('xyz'), null);
});
