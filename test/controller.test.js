import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIGGER } from '../src/controller.js';
import { panelIds, zoneFeatureId } from '../src/devices/index.js';
import { EVENT_TYPE, eventLine, flush, setup } from './helpers.js';

test('a zone event publishes the zone state', async () => {
  const { gladys, client } = setup();
  client.connect();
  client.emit('line', eventLine(EVENT_TYPE.UNSEALED, 2));
  await flush();
  const last = gladys.fake.states.at(-1);
  assert.equal(last.device_feature_external_id, zoneFeatureId(gladys, 2));
  assert.equal(last.state, 1);
});

test('arming publishes the panel features and one arming_changed event', async () => {
  const { gladys, client } = setup();
  client.connect();
  client.emit('line', eventLine(EVENT_TYPE.ARMED_AWAY));
  client.emit('line', eventLine(EVENT_TYPE.ARMED_AWAY));
  await flush();
  const events = gladys.fake.sceneEvents.filter((e) => e.key === TRIGGER.ARMING_CHANGED);
  assert.equal(events.length, 1, 'a repeated frame is not a new event');
  assert.deepEqual(events[0].data, { mode: 'armed_away', previous_mode: 'unknown' });
  const ids = panelIds(gladys);
  const away = gladys.fake.states.filter(
    (s) => s.device_feature_external_id === ids.feature('armed-away'),
  );
  assert.equal(away.at(-1).state, 1);
});

test('an alarm fires alarm_triggered once with the zone', async () => {
  const { gladys, client } = setup();
  client.connect();
  client.emit('line', eventLine(EVENT_TYPE.ALARM, 3));
  client.emit('line', eventLine(EVENT_TYPE.ALARM, 4));
  await flush();
  const events = gladys.fake.sceneEvents.filter((e) => e.key === TRIGGER.ALARM_TRIGGERED);
  assert.deepEqual(
    events.map((e) => e.data),
    [{ zone: 3 }],
  );
});

test('connection changes fire panel_connection and set the status', async () => {
  const { gladys, client } = setup();
  client.connect();
  client.emit('disconnected');
  await flush();
  const statuses = gladys.fake.sceneEvents.filter((e) => e.key === TRIGGER.PANEL_CONNECTION);
  assert.deepEqual(
    statuses.map((e) => e.data.status),
    ['connected', 'disconnected'],
  );
});

test('connecting asks the panel for the zone status', async () => {
  const { client } = setup();
  client.connect();
  await flush();
  assert.deepEqual(client.sent, ['S00E\r\n']);
});

test('commands carry the configured code', async () => {
  const { client, controller } = setup();
  client.connect();
  await controller.setArming('away');
  await controller.setArming('home');
  await controller.setArming('disarmed');
  await controller.panic();
  assert.deepEqual(client.sent.slice(1), ['A1234E\r\n', 'H1234E\r\n', '1234E\r\n', 'P1234E\r\n']);
  await assert.rejects(controller.setArming('night'), /Unknown arming mode/);
});

test('commands are refused without a valid code or a link', async () => {
  const noCode = setup({ host: 'h', code: '' });
  noCode.client.connect();
  await assert.rejects(noCode.controller.setArming('away'), /user code/);
  const down = setup();
  await assert.rejects(down.controller.panic(), /Not connected/);
  const noHost = setup({ host: '' });
  await assert.rejects(noHost.controller.refresh(), /No alarm panel configured/);
});
