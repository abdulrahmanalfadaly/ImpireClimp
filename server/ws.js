// A small WebSocket server on top of Node's own http, so the game has nothing to install.
// It covers what a browser sends: masked text frames, split messages, ping, pong and close. Anything else closes the connection.
import { createHash } from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX = 64 * 1024; // nothing a player sends is bigger than this
const BACKLOG = 4 * 1024 * 1024; // give up on a connection that stopped reading

export class Peer {
  constructor(socket, ip) {
    this.sock = socket; this.ip = ip; this.buf = Buffer.alloc(0); this.parts = []; this.size = 0; this.open = true; this.alive = true;
    this.onmessage = () => {}; this.onclose = () => {};
    socket.setNoDelay(true); socket.setTimeout(0);
    socket.on('data', (d) => this.data(d)); socket.on('error', () => this.end()); socket.on('close', () => this.end());
  }
  end() { if (!this.open) return; this.open = false; this.buf = Buffer.alloc(0); this.parts = []; this.sock.destroy(); this.onclose(); }
  close(code = 1000, why = '') { if (!this.open || this.closing) return; const b = Buffer.alloc(2 + Buffer.byteLength(why)); b.writeUInt16BE(code); b.write(why, 2); this.frame(8, b); this.closing = true; this.buf = Buffer.alloc(0); this.sock.end(); this.end2 = setTimeout(() => this.end(), 500); this.end2.unref?.(); }
  frame(op, body) {
    if (!this.open || this.closing || this.sock.destroyed) return; const n = body.length; let head;
    if (n < 126) head = Buffer.from([0x80 | op, n]); else if (n < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(n, 2); } else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
    this.sock.write(Buffer.concat([head, body])); if (this.sock.writableLength > BACKLOG) this.end();
  }
  send(text) { this.frame(1, Buffer.from(text)); }
  ping() { if (!this.alive) { this.end(); return; } this.alive = false; this.frame(9, Buffer.alloc(0)); }
  data(d) {
    if (!this.open || this.closing) return; this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    while (this.open && !this.closing && this.buf.length >= 2) {
      const b = this.buf; const fin = b[0] & 0x80; const op = b[0] & 0x0f; let n = b[1] & 0x7f; let at = 2;
      if ((b[0] & 0x70) || !(b[1] & 0x80) || (op >= 8 && (n > 125 || !fin))) { this.close(1002, 'bad frame'); return; }
      if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); at = 4; } else if (n === 127) { if (b.length < 10) return; const big = b.readBigUInt64BE(2); if (big > BigInt(MAX)) { this.close(1009, 'too big'); return; } n = Number(big); at = 10; }
      if (n > MAX || this.size + n > MAX) { this.close(1009, 'too big'); return; } if (b.length < at + 4 + n) return;
      const mask = b.subarray(at, at + 4); const body = Buffer.from(b.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) body[i] ^= mask[i & 3]; this.buf = b.subarray(at + 4 + n);
      if (op === 8) { this.close(1000); return; } if (op === 9) { this.frame(10, body); continue; } if (op === 10) { this.alive = true; continue; }
      if (op === 2 || op > 2 || (op === 0 && !this.parts.length) || (op === 1 && this.parts.length)) { this.close(1003, 'text only'); return; }
      this.alive = true; this.parts.push(body); this.size += n; if (fin) { const text = Buffer.concat(this.parts).toString('utf8'); this.parts = []; this.size = 0; this.onmessage(text); }
    }
  }
}

// Answers the browser's request to switch to a WebSocket. Only pages from this same server may connect.
export function accept(req, socket) {
  const key = req.headers['sec-websocket-key']; const { origin, host } = req.headers; let same = !origin; try { same = same || new URL(origin).host === host; } catch { same = false; }
  if (!same || req.headers.upgrade?.toLowerCase() !== 'websocket' || req.headers['sec-websocket-version'] !== '13' || !/^[A-Za-z0-9+/]{22}==$/.test(key || '')) { socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); return null; }
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + GUID).digest('base64')}\r\n\r\n`);
  return new Peer(socket, socket.remoteAddress);
}
