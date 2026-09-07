import sharp from "sharp";

const src = "public/estrela-capa.png";
const dest = "public/estrela-capa.png";

const { data, info } = await sharp(src)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width: w, height: h } = info;
const px = Buffer.from(data);
const n = w * h;
const pale = new Uint8Array(n);

function idx(x, y) {
  return (y * w + x) * 4;
}

function isPale(i) {
  if (px[i + 3] < 20) return true;
  const r = px[i];
  const g = px[i + 1];
  const b = px[i + 2];
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  return mn > 214 && mx - mn < 22;
}

for (let i = 0; i < n; i++) pale[i] = isPale(i * 4) ? 1 : 0;

const seen = new Uint8Array(n);
const bg = new Uint8Array(n);
const q = [];

function push(x, y) {
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const p = y * w + x;
  if (seen[p] || !pale[p]) return;
  seen[p] = 1;
  bg[p] = 1;
  q.push(p);
}

for (let x = 0; x < w; x++) {
  push(x, 0);
  push(x, h - 1);
}
for (let y = 0; y < h; y++) {
  push(0, y);
  push(w - 1, y);
}

while (q.length) {
  const p = q.pop();
  const x = p % w;
  const y = (p - x) / w;
  push(x - 1, y);
  push(x + 1, y);
  push(x, y - 1);
  push(x, y + 1);
}

const keep0 = new Uint8Array(n);
for (let p = 0; p < n; p++) {
  if (!bg[p] && !pale[p]) keep0[p] = 1;
}

function erode(srcMask) {
  const out = new Uint8Array(n);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (
        srcMask[p] &&
        srcMask[p - 1] &&
        srcMask[p + 1] &&
        srcMask[p - w] &&
        srcMask[p + w]
      ) {
        out[p] = 1;
      }
    }
  }
  return out;
}

function dilate(srcMask) {
  const out = srcMask.slice();
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (srcMask[p]) {
        out[p - 1] = 1;
        out[p + 1] = 1;
        out[p - w] = 1;
        out[p + w] = 1;
      }
    }
  }
  return out;
}

const opened = keep0;

const label = new Int32Array(n).fill(-1);
let labels = 0;
const sizes = [];

for (let p = 0; p < n; p++) {
  if (!opened[p] || label[p] !== -1) continue;
  const id = labels++;
  sizes[id] = 0;
  const stack = [p];
  label[p] = id;
  while (stack.length) {
    const cur = stack.pop();
    sizes[id]++;
    const x = cur % w;
    const y = (cur - x) / w;
    const nbs = [cur - 1, cur + 1, cur - w, cur + w];
    for (const nb of nbs) {
      if (nb < 0 || nb >= n) continue;
      const nx = nb % w;
      if (Math.abs(nx - x) + Math.abs(((nb - nx) / w) - y) !== 1) continue;
      if (!opened[nb] || label[nb] !== -1) continue;
      label[nb] = id;
      stack.push(nb);
    }
  }
}

const main = sizes.reduce((best, size, id) => (size > sizes[best] ? id : best), 0);
let mainMask = new Uint8Array(n);
for (let p = 0; p < n; p++) {
  if (label[p] === main) mainMask[p] = 1;
}
for (let i = 0; i < 1; i++) mainMask = dilate(mainMask);

for (let p = 0; p < n; p++) {
  const i = p * 4;
  if (!keep0[p] || !mainMask[p]) {
    px[i + 3] = 0;
  }
}

await sharp(px, { raw: { width: w, height: h, channels: 4 } })
  .png()
  .toFile(dest);

console.log({ w, h, labels, mainSize: sizes[main], dest });
