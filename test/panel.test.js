import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMMAND, EVENT_TYPE, buildPacket } from '../src/ness/protocol.js';
import { MODE, createPanel } from '../src/ness/panel.js';

const event = (type, zone = 0) =>
  buildPacket(COMMAND.EVENT, [type, zone, 0].map((n) => n.toString(16).padStart(2, '0')).join(''));

test('zones open and close, once per transition', () => {
  const panel = createPanel(8);
  assert.deepEqual(panel.handleLine(event(EVENT_TYPE.UNSEALED, 2)), [
    { kind: 'zone', zone: 2, open: true },
  ]);
  assert.deepEqual(panel.handleLine(event(EVENT_TYPE.UNSEALED, 2)), [], 'repeat is no change');
  assert.deepEqual(panel.handleLine(event(EVENT_TYPE.SEALED, 2)), [
    { kind: 'zone', zone: 2, open: false },
  ]);
  assert.deepEqual(panel.handleLine(event(EVENT_TYPE.UNSEALED, 20)), [], 'out of range');
});

test('arming goes through the exit delay then to the armed mode', () => {
  const panel = createPanel(8);
  assert.equal(panel.state.mode, MODE.UNKNOWN);
  panel.handleLine(event(EVENT_TYPE.EXIT_DELAY_START));
  assert.equal(panel.state.mode, MODE.ARMING);
  const changes = panel.handleLine(event(EVENT_TYPE.ARMED_HOME));
  assert.deepEqual(changes, [{ kind: 'mode', mode: MODE.ARMED_HOME, previous: MODE.ARMING }]);
  panel.handleLine(event(EVENT_TYPE.ENTRY_DELAY_START));
  assert.equal(panel.state.mode, MODE.PENDING);
});

test('an alarm is reported once, and disarming clears it', () => {
  const panel = createPanel(8);
  assert.deepEqual(panel.handleLine(event(EVENT_TYPE.ALARM, 4)), [
    { kind: 'alarm', triggered: true, zone: 4 },
  ]);
  assert.deepEqual(panel.handleLine(event(EVENT_TYPE.ALARM, 5)), [], 'already triggered');
  const changes = panel.handleLine(event(EVENT_TYPE.DISARMED));
  assert.deepEqual(
    changes.map((c) => c.kind),
    ['mode', 'alarm'],
  );
  assert.equal(panel.state.triggered, false);
});

test('a zone status answer syncs every zone', () => {
  const panel = createPanel(8);
  panel.handleLine(event(EVENT_TYPE.UNSEALED, 1));
  const changes = panel.handleLine(buildPacket(COMMAND.STATUS_ANSWER, '0004'));
  assert.deepEqual(changes, [
    { kind: 'zone', zone: 1, open: false },
    { kind: 'zone', zone: 3, open: true },
  ]);
});

test('garbage lines change nothing', () => {
  assert.deepEqual(createPanel(8).handleLine('nonsense'), []);
});
