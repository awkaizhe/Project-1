import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

/**
 * Turns whatever is stored in an item's image_url into a local image file that the similarity engines can read.
 * Items can hold: an uploaded file ("/uploads/x.png"), a full URL pointing at our own uploads, a pasted web image
 * URL (https://...), or an inline data URL. Remote and inline images are cached under data/cache.
 */
const cacheDir = path.join(process.cwd(), 'data', 'cache');
const getUploadsDir = () => (process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.join(process.cwd(), 'data', 'uploads'));
const MAX_BYTES = 8 * 1024 * 1024;
const extByType: Record<string, string> = { 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif' };

export type ImageResult = { file?: string; reason?: string };

function isPrivateAddress(address: string): boolean {
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
  }
  const lower = address.toLowerCase();
  return lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80') || lower.startsWith('::ffff:127.') || lower.startsWith('::ffff:10.') || lower.startsWith('::ffff:192.168.');
}

async function assertPublicHost(url: URL) {
  if (process.env.ALLOW_PRIVATE_IMAGE_FETCH === 'true') return;
  const addresses = await dns.lookup(url.hostname, { all: true });
  if (!addresses.length || addresses.some((entry) => isPrivateAddress(entry.address))) throw new Error('private address');
}

async function download(rawUrl: string): Promise<{ bytes: Buffer; type: string }> {
  let url = new URL(rawUrl);
  for (let hop = 0; hop < 4; hop++) {
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('unsupported protocol');
    await assertPublicHost(url);
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 PerStyleAI', Accept: 'image/*' } });
    if (response.status >= 300 && response.status < 400 && response.headers.get('location')) { url = new URL(response.headers.get('location')!, url); continue; }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!type.startsWith('image/')) throw new Error('not an image');
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > MAX_BYTES) throw new Error('image too large');
    return { bytes, type };
  }
  throw new Error('too many redirects');
}

export async function resolveImageFile(imageUrl: string | null | undefined): Promise<ImageResult> {
  const value = String(imageUrl || '').trim();
  if (!value) return { reason: 'no image' };
  try {
    // 1. Our own uploads: "/uploads/x.png" or "http://localhost:3000/uploads/x.png?v=1"
    let pathname = value;
    if (/^https?:\/\//i.test(value)) pathname = new URL(value).pathname;
    if (pathname.startsWith('/uploads/')) {
      const name = path.basename(decodeURIComponent(pathname));
      const local = path.join(getUploadsDir(), name);
      if (fs.existsSync(local)) return { file: local };
      if (!/^https?:\/\//i.test(value)) return { reason: 'file missing from the uploads folder' };
    }
    fs.mkdirSync(cacheDir, { recursive: true });
    const key = crypto.createHash('sha1').update(value).digest('hex');
    // 2. Inline data URL
    const data = /^data:(image\/[a-z+.-]+);base64,(.+)$/is.exec(value);
    if (data) {
      const file = path.join(cacheDir, key + (extByType[data[1].toLowerCase()] || '.png'));
      if (!fs.existsSync(file)) fs.writeFileSync(file, Buffer.from(data[2], 'base64'));
      return { file };
    }
    // 3. Web image URL (downloaded once, then cached)
    if (/^https?:\/\//i.test(value)) {
      const cached = fs.readdirSync(cacheDir).find((name) => name.startsWith(key + '.'));
      if (cached) return { file: path.join(cacheDir, cached) };
      const { bytes, type } = await download(value);
      const file = path.join(cacheDir, key + (extByType[type] || '.jpg'));
      fs.writeFileSync(file, bytes);
      return { file };
    }
    return { reason: 'unsupported image address' };
  } catch (error) {
    return { reason: (error as Error).message || 'unreadable' };
  }
}

/** Resolve many images with limited concurrency. */
export async function resolveMany<T extends { image_url: string }>(items: T[], concurrency = 6): Promise<(T & ImageResult)[]> {
  const out: (T & ImageResult)[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = { ...items[i], ...(await resolveImageFile(items[i].image_url)) }; }
  }));
  return out;
}
