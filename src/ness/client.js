// -----------------------------------------------------------------------------
// TCP link to the panel (serial-over-IP bridge, or the panel's own IP232
// module): line-oriented, reconnects by itself. `connect` is injectable so the
// tests never open a socket.
// -----------------------------------------------------------------------------

import net from 'node:net';
import { EventEmitter } from 'node:events';

export class NessClient extends EventEmitter {
  constructor({ host, port, connect = net.connect, reconnectMs = 10_000 }) {
    super();
    this.host = host;
    this.port = port;
    this.connectFn = connect;
    this.reconnectMs = reconnectMs;
    this.socket = null;
    this.connected = false;
    this.stopped = true;
    this.timer = null;
  }

  start() {
    this.stopped = false;
    this.open();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
    this.timer = null;
    const { socket } = this;
    this.socket = null;
    if (socket) {
      socket.removeAllListeners();
      socket.on('error', () => {});
      socket.destroy();
    }
    this.markDisconnected();
  }

  open() {
    let buffer = '';
    const socket = this.connectFn({ host: this.host, port: this.port });
    this.socket = socket;
    socket.setEncoding?.('ascii');
    socket.on('connect', () => {
      this.connected = true;
      this.emit('connected');
    });
    socket.on('data', (chunk) => {
      buffer += chunk;
      // A panel never sends more than a few hundred bytes without a newline.
      if (buffer.length > 4096) buffer = '';
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop();
      for (const line of lines) {
        if (line.trim()) this.emit('line', line.trim());
      }
    });
    socket.on('error', (err) => this.emit('error', err));
    socket.on('close', () => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.markDisconnected();
      if (!this.stopped) {
        this.timer = setTimeout(() => this.open(), this.reconnectMs);
        this.timer.unref?.();
      }
    });
  }

  markDisconnected() {
    if (this.connected) {
      this.connected = false;
      this.emit('disconnected');
    }
  }

  /** Write a command; rejects when the link is down. */
  send(text) {
    if (!this.connected || !this.socket) {
      return Promise.reject(new Error('Not connected to the alarm panel'));
    }
    return new Promise((resolve, reject) => {
      this.socket.write(text, 'ascii', (err) => (err ? reject(err) : resolve()));
    });
  }
}
