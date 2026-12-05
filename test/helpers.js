import { EventEmitter } from 'node:events';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createController } from '../src/controller.js';
import { normalizeConfig } from '../src/config.js';
import { COMMAND, EVENT_TYPE, buildPacket } from '../src/ness/protocol.js';

export class FakeClient extends EventEmitter {
  sent = [];
  connected = false;
  start() {}
  stop() {
    this.connected = false;
  }
  async send(text) {
    if (!this.connected) throw new Error('Not connected to the alarm panel');
    this.sent.push(text);
  }
  connect() {
    this.connected = true;
    this.emit('connected');
  }
}

export const eventLine = (type, zone = 0) =>
  buildPacket(COMMAND.EVENT, [type, zone, 0].map((n) => n.toString(16).padStart(2, '0')).join(''));

export { EVENT_TYPE };

// Let the fire-and-forget publications settle.
export const flush = () => new Promise((resolve) => setImmediate(resolve));

export function setup(rawConfig = { host: '10.0.0.2', code: '1234', zones: 4 }) {
  const gladys = createFakeGladys();
  const client = new FakeClient();
  const controller = createController(gladys, { createClient: () => client });
  const config = normalizeConfig(rawConfig);
  controller.start(config);
  return { gladys, client, controller, config };
}
