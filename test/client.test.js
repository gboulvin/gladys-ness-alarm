import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { NessClient } from '../src/ness/client.js';

class FakeSocket extends EventEmitter {
  written = [];
  setEncoding() {}
  write(text, _enc, cb) {
    this.written.push(text);
    cb();
  }
  destroy() {
    this.emit('close');
  }
}

function setup() {
  const sockets = [];
  const client = new NessClient({
    host: 'h',
    port: 1,
    reconnectMs: 5,
    connect: () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    },
  });
  return { client, sockets };
}

test('lines are split across chunks and sent as they complete', () => {
  const { client, sockets } = setup();
  const lines = [];
  client.on('line', (line) => lines.push(line));
  client.start();
  sockets[0].emit('connect');
  sockets[0].emit('data', 'aa\r\nb');
  sockets[0].emit('data', 'b\r\n\r\n');
  assert.deepEqual(lines, ['aa', 'bb']);
  client.stop();
});

test('send writes when connected and rejects when not', async () => {
  const { client, sockets } = setup();
  await assert.rejects(client.send('x'), /Not connected/);
  client.start();
  sockets[0].emit('connect');
  await client.send('S00E\r\n');
  assert.deepEqual(sockets[0].written, ['S00E\r\n']);
  client.stop();
  await assert.rejects(client.send('x'), /Not connected/);
});

test('it reconnects after the link drops, and not after stop()', async () => {
  const { client, sockets } = setup();
  const events = [];
  client.on('connected', () => events.push('up'));
  client.on('disconnected', () => events.push('down'));
  client.start();
  sockets[0].emit('connect');
  sockets[0].emit('close');
  assert.deepEqual(events, ['up', 'down']);
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(sockets.length, 2, 'reconnected');
  client.stop();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(sockets.length, 2, 'no reconnection once stopped');
});
