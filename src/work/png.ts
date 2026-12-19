// Reads and writes PNG pictures, for a modder's own image: 8 or 16 bits, grey, colour or palette, with or without
// alpha, not interlaced (REDbridge turns any other picture into such a PNG first). In memory always RGBA, 8 bits.
// Only Node's own zlib. No VS Code imports.
import * as zlib from 'node:zlib';

export interface Picture { width: number; height: number; /** Four bytes a pixel: red, green, blue, alpha. */ data: Uint8Array }

const SIGN = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

export function readPng(file: Uint8Array): Picture {
  const b = Buffer.from(file.buffer, file.byteOffset, file.byteLength);
  if (b.length < 33 || !b.subarray(0, 8).equals(SIGN)) throw new Error('This is not a PNG picture.');
  const [width, height] = [b.readUInt32BE(16), b.readUInt32BE(20)];
  const [bits, kind, interlaced] = [b[24], b[25], b[28]];
  const channels = CHANNELS[kind];
  if (!channels || (bits !== 8 && bits !== 16) || interlaced) throw new Error('EDGEfx cannot read this kind of PNG. Save it as a plain PNG, 8 bits a channel.');
  if (width * height > 8192 * 8192) throw new Error('This picture is larger than 8192 by 8192.');
  const idat: Buffer[] = [];
  let palette: Buffer | undefined;
  let clear: Buffer | undefined;
  for (let at = 8; at + 8 <= b.length;) {
    const size = b.readUInt32BE(at);
    const type = b.toString('latin1', at + 4, at + 8);
    const body = b.subarray(at + 8, at + 8 + size);
    if (type === 'IDAT') idat.push(body);
    if (type === 'PLTE') palette = body;
    if (type === 'tRNS') clear = body;
    if (type === 'IEND') break;
    at += size + 12;
  }
  const step = channels * (bits / 8); // bytes a pixel
  const line = width * step;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  if (raw.length < (line + 1) * height) throw new Error('This PNG is cut short.');
  const px = Buffer.alloc(line * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (line + 1)];
    const from = y * (line + 1) + 1;
    const to = y * line;
    // A loop for each filter: a gallery reads many sheets of 2048 by 2048.
    if (!filter || (filter === 2 && !y)) { raw.copy(px, to, from, from + line); continue; }
    if (filter === 1) { for (let x = 0; x < line; x++) px[to + x] = raw[from + x] + (x >= step ? px[to + x - step] : 0); continue; }
    if (filter === 2) { for (let x = 0; x < line; x++) px[to + x] = raw[from + x] + px[to + x - line]; continue; }
    if (filter === 3) { for (let x = 0; x < line; x++) px[to + x] = raw[from + x] + (((x >= step ? px[to + x - step] : 0) + (y ? px[to + x - line] : 0)) >> 1); continue; }
    if (filter !== 4) throw new Error('This PNG is damaged.');
    for (let x = 0; x < line; x++) {
      const left = x >= step ? px[to + x - step] : 0;
      const up = y ? px[to + x - line] : 0;
      const corner = y && x >= step ? px[to + x - line - step] : 0;
      const a = Math.abs(up - corner), c = Math.abs(left - corner), d = Math.abs(left + up - 2 * corner);
      px[to + x] = raw[from + x] + (a <= c && a <= d ? left : c <= d ? up : corner);
    }
  }
  const data = new Uint8Array(width * height * 4);
  const wide = bits / 8; // of 16 bits the high byte is enough
  for (let i = 0; i < width * height; i++) {
    const at = i * step;
    const v = (c: number) => px[at + c * wide];
    const o = i * 4;
    if (kind === 3) {
      const n = px[at];
      if (!palette || n * 3 + 2 >= palette.length) throw new Error('This PNG names a colour its palette does not have.');
      data.set([palette[n * 3], palette[n * 3 + 1], palette[n * 3 + 2], clear && n < clear.length ? clear[n] : 255], o);
    } else if (channels <= 2) data.set([v(0), v(0), v(0), channels === 2 ? v(1) : 255], o);
    else data.set([v(0), v(1), v(2), channels === 4 ? v(3) : 255], o);
  }
  return { width, height, data };
}

const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Buffer): number => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

export function writePng({ width, height, data }: Picture): Buffer {
  const chunk = (type: string, body: Buffer): Buffer => {
    const named = Buffer.concat([Buffer.from(type, 'latin1'), body]);
    const out = Buffer.alloc(named.length + 8);
    out.writeUInt32BE(body.length, 0); named.copy(out, 4); out.writeUInt32BE(crc(named), named.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) raw.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  return Buffer.concat([SIGN, chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

/** Whole blocks of pixels made one, weighed by alpha: the quick first part of a large shrink. */
function blocks(p: Picture, by: number): Picture {
  const [width, height] = [Math.floor(p.width / by), Math.floor(p.height / by)];
  const data = new Uint8Array(width * height * 4);
  const all = by * by;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let v = 0; v < by; v++) for (let i = ((y * by + v) * p.width + x * by) * 4, end = i + by * 4; i < end; i += 4) { const w = p.data[i + 3]; r += p.data[i] * w; g += p.data[i + 1] * w; b += p.data[i + 2] * w; a += w; }
    const o = (y * width + x) * 4;
    if (a) { data[o] = Math.round(r / a); data[o + 1] = Math.round(g / a); data[o + 2] = Math.round(b / a); data[o + 3] = Math.round(a / all); }
  }
  return { width, height, data };
}

/** A picture in another size: each new pixel is the mean of those it covers, or the nearest mix when it grows. */
export function resize(p: Picture, width: number, height: number): Picture {
  const by = Math.floor(Math.min(p.width / width, p.height / height));
  if (by >= 2 && p.width % by === 0 && p.height % by === 0) p = blocks(p, by);
  if (p.width === width && p.height === height) return p;
  // First across, then down; colour is weighed by alpha, so a clear edge does not darken.
  const pass = (src: Float64Array, w: number, h: number, to: number): Float64Array => {
    const out = new Float64Array(to * h * 4);
    const by = w / to;
    for (let x = 0; x < to; x++) {
      const mid = (x + 0.5) * by - 0.5;
      const reach = Math.max(1, by);
      const [a, b] = [Math.max(0, Math.ceil(mid - reach)), Math.min(w - 1, Math.floor(mid + reach))];
      const weights = Array.from({ length: b - a + 1 }, (_, i) => Math.max(0, 1 - Math.abs(a + i - mid) / reach));
      const all = weights.reduce((n, v) => n + v, 0) || 1;
      for (let y = 0; y < h; y++) for (let c = 0; c < 4; c++) { let n = 0; for (let i = a; i <= b; i++) n += src[(y * w + i) * 4 + c] * weights[i - a]; out[(y * to + x) * 4 + c] = n / all; }
    }
    return out;
  };
  const turned = (src: Float64Array, w: number, h: number): Float64Array => { const out = new Float64Array(src.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) out[(x * h + y) * 4 + c] = src[(y * w + x) * 4 + c]; return out; };
  let f: Float64Array = new Float64Array(p.data.length);
  for (let i = 0; i < p.data.length; i += 4) { const a = p.data[i + 3]; f[i] = p.data[i] * a; f[i + 1] = p.data[i + 1] * a; f[i + 2] = p.data[i + 2] * a; f[i + 3] = a; }
  f = turned(pass(f, p.width, p.height, width), width, p.height);
  f = turned(pass(f, p.height, width, height), height, width);
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < f.length; i += 4) { const a = f[i + 3]; for (let c = 0; c < 3; c++) data[i + c] = a > 0 ? Math.round(Math.min(255, f[i + c] / a)) : 0; data[i + 3] = Math.round(Math.min(255, a)); }
  return { width, height, data };
}

/** The nearest size the game's textures come in: a power of two, from 32 to 4096. */
export const textureSide = (n: number): number => Math.min(4096, Math.max(32, 2 ** Math.round(Math.log2(Math.max(1, n)))));
