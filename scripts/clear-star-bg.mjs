import { readFileSync, writeFileSync } from "node:fs";

const src = process.argv[2];
const dest = process.argv[3] ?? src;
const buf = readFileSync(src);

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function readCrcOk() {
  return true;
}

const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
if (!buf.subarray(0, 8).equals(pngSig)) throw new Error("not png");

let off = 8;
let width = 0;
let height = 0;
let bitDepth = 0;
let colorType = 0;
const idat = [];

while (off < buf.length) {
  const len = buf.readUInt32BE(off);
  const type = buf.toString("ascii", off + 4, off + 8);
  const data = buf.subarray(off + 8, off + 8 + len);
  if (type === "IHDR") {
    width = data.readUInt32BE(0);
    height = data.readUInt32BE(4);
    bitDepth = data[8];
    colorType = data[9];
  } else if (type === "IDAT") {
    idat.push(data);
  } else if (type === "IEND") {
    break;
  }
  off += 12 + len;
}

if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
  throw new Error(`unsupported png ${bitDepth}/${colorType}`);
}

const zlib = await import("node:zlib");
const raw = zlib.inflateSync(Buffer.concat(idat));
const bpp = colorType === 6 ? 4 : 3;
const stride = width * bpp;
const out = Buffer.alloc(height * width * 4);
let i = 0;
const prev = Buffer.alloc(stride);
const cur = Buffer.alloc(stride);

for (let y = 0; y < height; y++) {
  const filter = raw[i++];
  raw.copy(cur, 0, i, i + stride);
  i += stride;
  for (let x = 0; x < stride; x++) {
    const left = x >= bpp ? cur[x - bpp] : 0;
    const up = prev[x];
    const upLeft = x >= bpp ? prev[x - bpp] : 0;
    let val = cur[x];
    if (filter === 1) val = (val + left) & 255;
    else if (filter === 2) val = (val + up) & 255;
    else if (filter === 3) val = (val + Math.floor((left + up) / 2)) & 255;
    else if (filter === 4) val = (val + paeth(left, up, upLeft)) & 255;
    cur[x] = val;
  }
  for (let x = 0; x < width; x++) {
    const r = cur[x * bpp];
    const g = cur[x * bpp + 1];
    const b = cur[x * bpp + 2];
    const a = bpp === 4 ? cur[x * bpp + 3] : 255;
    const maxc = Math.max(r, g, b);
    const minc = Math.min(r, g, b);
    const pale = minc > 210 && maxc - minc < 28;
    const o = (y * width + x) * 4;
    out[o] = r;
    out[o + 1] = g;
    out[o + 2] = b;
    out[o + 3] = pale ? 0 : a;
  }
  cur.copy(prev);
}

function crc32(bytes) {
  let c = ~0;
  for (let n = 0; n < bytes.length; n++) {
    c ^= bytes[n];
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const outb = Buffer.alloc(12 + data.length);
  outb.writeUInt32BE(data.length, 0);
  body.copy(outb, 4);
  outb.writeUInt32BE(crc32(body), 8 + data.length);
  return outb;
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(width, 0);
ihdr.writeUInt32BE(height, 4);
ihdr[8] = 8;
ihdr[9] = 6;
const rowSize = width * 4 + 1;
const filtered = Buffer.alloc(rowSize * height);
for (let y = 0; y < height; y++) {
  filtered[y * rowSize] = 0;
  out.copy(filtered, y * rowSize + 1, y * width * 4, (y + 1) * width * 4);
}
const deflated = zlib.deflateSync(filtered);
const png = Buffer.concat([
  pngSig,
  chunk("IHDR", ihdr),
  chunk("IDAT", deflated),
  chunk("IEND", Buffer.alloc(0)),
]);
writeFileSync(dest, png);
console.log(`ok ${width}x${height} -> ${dest}`);
