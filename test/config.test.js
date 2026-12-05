import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, parseZoneList, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  const config = normalizeConfig();
  for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
    assert.deepEqual(config[key], value);
  }
  assert.deepEqual(config.motionZoneList, []);
});

test('normalizeConfig coerces strings from the form and clamps the values', () => {
  const config = normalizeConfig({ host: ' 10.0.0.2 ', port: '4000', zones: '16', code: ' 1234 ' });
  assert.equal(config.host, '10.0.0.2');
  assert.equal(config.port, 4000);
  assert.equal(config.zones, 16);
  assert.equal(config.code, '1234');
  assert.equal(normalizeConfig({ zones: 99 }).zones, 32);
  assert.equal(normalizeConfig({ zones: 'abc' }).zones, 8);
  assert.equal(normalizeConfig({ port: 70000 }).port, 4999);
});

test('parseZoneList keeps valid, unique zone numbers only', () => {
  assert.deepEqual(parseZoneList('3, 4;4 x 99 0'), [3, 4]);
  assert.deepEqual(parseZoneList('', 8), []);
  assert.deepEqual(parseZoneList('9', 8), []);
  assert.deepEqual(normalizeConfig({ zones: 8, motion_zones: '2,12' }).motionZoneList, [2]);
});
