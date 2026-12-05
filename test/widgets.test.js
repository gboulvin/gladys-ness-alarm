import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { ALARM_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { EVENT_TYPE, eventLine, setup } from './helpers.js';

const widget = WIDGETS[ALARM_STATUS_WIDGET];
const get = (gladys, controller) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', controller });

test('the content is valid whatever the panel state', async () => {
  const { gladys, client, controller } = setup();
  assert.deepEqual(validateWidgetContent(await get(gladys, controller)), [], 'unreachable');
  client.connect();
  client.emit('line', eventLine(EVENT_TYPE.UNSEALED, 1));
  client.emit('line', eventLine(EVENT_TYPE.ALARM, 1));
  client.emit('line', eventLine(EVENT_TYPE.ARMED_AWAY));
  const content = await get(gladys, controller);
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.ok(
    status.items.some((i) => i.value === '1' && i.color === 'warning'),
    'one open zone',
  );
  assert.ok(
    status.items.some((i) => i.color === 'danger'),
    'alarm shown',
  );
});

test('the widget works before any panel is configured', async () => {
  const { gladys, controller } = setup({ host: '' });
  assert.deepEqual(validateWidgetContent(await get(gladys, controller)), []);
});

test('every button is handled and answers a short toast', async () => {
  const { gladys, client, controller } = setup();
  client.connect();
  const buttons = (await get(gladys, controller)).components.filter((c) => c.type === 'button');
  assert.equal(buttons.length, 4);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: {},
      settings: {},
      controller,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
  assert.deepEqual(client.sent.slice(1), ['A1234E\r\n', 'H1234E\r\n', '1234E\r\n', 'P1234E\r\n']);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  const { gladys, controller } = setup();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, settings: {}, controller }),
    /Unknown widget action/,
  );
});

test('a failing command reaches the user as an error', async () => {
  const { gladys, controller } = setup();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'panic', params: {}, settings: {}, controller }),
    /Not connected/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
