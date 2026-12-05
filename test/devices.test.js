import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_FEATURE_CATEGORIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  PANEL_FEATURE,
  buildDiscoveredDevices,
  handleSetValue,
  panelIds,
  panelValues,
} from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { setup } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ host: 'h', zones: 5, motion_zones: '2' });

test('one panel plus one device per zone, accepted by Gladys', async () => {
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, 6);
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(devices);
  assert.equal(fresh.fake.discoveredDevices.length, 6);
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const f of device.features) {
      for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(f[key], undefined, `${device.external_id}: ${key}`);
      }
      assert.ok(f.min <= f.max);
    }
  }
});

test('motion zones are motion sensors, the others opening sensors', () => {
  const devices = buildDiscoveredDevices(gladys, config);
  const category = (i) => devices[i].features[0].category;
  assert.equal(category(2), DEVICE_FEATURE_CATEGORIES.MOTION_SENSOR);
  assert.equal(category(1), DEVICE_FEATURE_CATEGORIES.OPENING_SENSOR);
});

test('external ids are stable: they depend on the zone number only', () => {
  const ids = buildDiscoveredDevices(gladys, config).map((d) => d.external_id);
  const again = buildDiscoveredDevices(gladys, normalizeConfig({ host: 'other', zones: 5 })).map(
    (d) => d.external_id,
  );
  assert.deepEqual(ids, again);
  assert.equal(new Set(ids).size, ids.length);
});

test('panelValues maps every mode', () => {
  assert.deepEqual(panelValues('disarmed', false), { 'armed-away': 0, 'armed-home': 0, alarm: 0 });
  assert.deepEqual(panelValues('armed_away', false), {
    'armed-away': 1,
    'armed-home': 0,
    alarm: 0,
  });
  assert.deepEqual(panelValues('armed_home', true), { 'armed-away': 0, 'armed-home': 1, alarm: 1 });
  assert.deepEqual(panelValues('arming', false), { 'armed-away': 0, 'armed-home': 0, alarm: 0 });
});

test('setting the panel features arms and disarms, the alarm is read-only', async () => {
  const { gladys: g, client, controller } = setup();
  client.connect();
  const ids = panelIds(g);
  const feature = (key) => ({ external_id: ids.feature(key) });
  await handleSetValue(g, controller, feature(PANEL_FEATURE.ARMED_AWAY), 1);
  await handleSetValue(g, controller, feature(PANEL_FEATURE.ARMED_HOME), 1);
  await handleSetValue(g, controller, feature(PANEL_FEATURE.ARMED_HOME), 0);
  assert.deepEqual(client.sent.slice(1), ['A1234E\r\n', 'H1234E\r\n', '1234E\r\n']);
  await assert.rejects(handleSetValue(g, controller, feature(PANEL_FEATURE.ALARM), 1), /read-only/);
});
