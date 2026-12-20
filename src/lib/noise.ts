const cache = new Map<number, string>();

/** A square tile of random grey specks as a data URL. Browser only. */
export function noiseTile(size = 160): string {
  const hit = cache.get(size);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(size, size);
  const px = new Uint32Array(img.data.buffer);
  for (let i = 0; i < px.length; i++) {
    const v = (Math.random() * 255) | 0;
    const a = (Math.random() * 255) | 0;
    px[i] = (a << 24) | (v << 16) | (v << 8) | v;
  }
  ctx.putImageData(img, 0, 0);
  const url = c.toDataURL("image/png");
  cache.set(size, url);
  return url;
}

/** Deterministic 0..1 value for an index, the same on the server and in the browser. */
export function seeded(index: number, salt = 0): number {
  let t = (Math.imul(index + 1, 0x9e3779b1) + Math.imul(salt + 1, 0x85ebca6b)) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
