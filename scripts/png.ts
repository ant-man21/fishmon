// A tiny PNG writer, so the art scripts need no packages.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4), t = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4);
  len.writeUInt32BE(data.length); c.writeUInt32BE(crc(t));
  return Buffer.concat([len, t, c]);
}
export class Canvas {
  data: Uint8Array;
  constructor(public_w: number, public_h: number, bg: [number, number, number]) {
    this.w = public_w; this.h = public_h;
    this.data = new Uint8Array(this.w * this.h * 4);
    for (let i = 0; i < this.w * this.h; i++) this.data.set([...bg, 255], i * 4);
  }
  w: number; h: number;
  blit(s: { w: number; h: number; data: ArrayLike<number> }, x0: number, y0: number, k = 1): void {
    for (let y = 0; y < s.h * k; y++) for (let x = 0; x < s.w * k; x++) {
      const o = (Math.floor(y / k) * s.w + Math.floor(x / k)) * 4, X = x0 + x, Y = y0 + y;
      if (s.data[o + 3] && X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.data.set([s.data[o], s.data[o + 1], s.data[o + 2], 255], (Y * this.w + X) * 4);
    }
  }
  save(path: string): void {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    for (let y = 0; y < this.h; y++) Buffer.from(this.data.buffer, y * this.w * 4, this.w * 4).copy(raw, y * (this.w * 4 + 1) + 1);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.w, 0); ihdr.writeUInt32BE(this.h, 4); ihdr[8] = 8; ihdr[9] = 6;
    writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  }
}
