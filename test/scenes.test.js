import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { TRIGGER } from '../src/controller.js';
import { EVENT_TYPE, eventLine, flush, setup } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);
const declaration = (list, key) => manifest[list].find((entry) => entry.key === key);

test('set_arming sends the command and reports it', async () => {
  const { gladys, client, controller } = setup();
  client.connect();
  const out = await SCENE_ACTIONS.set_arming(gladys, { fields: { mode: 'away' }, controller });
  assert.deepEqual(out, { sent: true });
  assert.equal(client.sent.at(-1), 'A1234E\r\n');
});

test('a refused command is reported through the output, not thrown', async () => {
  const { gladys, controller } = setup();
  assert.deepEqual(await SCENE_ACTIONS.panic(gladys, { controller }), { sent: false });
});

test('panic and refresh_status', async () => {
  const { gladys, client, controller } = setup();
  client.connect();
  assert.deepEqual(await SCENE_ACTIONS.panic(gladys, { controller }), { sent: true });
  assert.deepEqual(await SCENE_ACTIONS.refresh_status(gladys, { controller }), {
    sent: true,
    connected: true,
  });
});

test('scene action outputs and select values match the manifest', async () => {
  const { gladys, client, controller } = setup();
  client.connect();
  const modes = declaration('scene_actions', 'set_arming').fields[0].options.map((o) => o.value);
  for (const mode of modes) {
    const out = await SCENE_ACTIONS.set_arming(gladys, { fields: { mode }, controller });
    assert.equal(out.sent, true, mode);
  }
  for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
    const out = await handler(gladys, { fields: { mode: 'away' }, controller });
    for (const k of Object.keys(out)) {
      assert.ok(keysOf(declaration('scene_actions', key).outputs).includes(k), `${key}.${k}`);
    }
  }
});

test('trigger data only carries declared keys, with valid filter values', async () => {
  const { gladys, client } = setup();
  client.connect();
  client.emit('line', eventLine(EVENT_TYPE.ARMED_NIGHT));
  client.emit('line', eventLine(EVENT_TYPE.ALARM, 2));
  client.emit('disconnected');
  await flush();
  const fired = new Set();
  for (const { key, data } of gladys.fake.sceneEvents) {
    fired.add(key);
    const trigger = declaration('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [k, v] of Object.entries(data)) {
      assert.ok(declared.includes(k), `${key}.${k} would be dropped`);
      assert.ok(typeof v !== 'object');
    }
    const select = trigger.fields.find((f) => f.options && data[f.key] !== undefined);
    if (select) {
      assert.ok(
        select.options.some((o) => o.value === data[select.key]),
        `${key}.${select.key}`,
      );
    }
  }
  assert.deepEqual([...fired].sort(), Object.values(TRIGGER).sort());
});

test('test_connection answers in four languages', async () => {
  const { gladys, client, controller } = setup();
  const down = await ACTIONS.test_connection(gladys, { controller });
  assert.match(down.en, /not reachable/);
  client.connect();
  const up = await ACTIONS.test_connection(gladys, { controller });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(up[lang]);
});
