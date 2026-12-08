import sharp from 'sharp';

/**
 * Local visual-similarity engine (used when the Python EfficientNet + FAISS service is not running).
 *
 * It is a real content-based image retrieval method, not a placeholder: every image is turned into a
 * descriptor made of (1) a centre-weighted colour histogram, (2) a coarse spatial colour layout and
 * (3) a gradient-orientation (edge/shape) histogram. Two images are compared with these three cues.
 */
type Descriptor = { colour: Float32Array; shape: Float32Array; edges: Float32Array };

const SIZE = 64;
const GRID = 4;
const SHAPE_GRID = 8;
const ORIENTATIONS = 8;
const NEUTRAL_LEVELS = 4;
const HUES = 12;
const COLOUR_BINS = 1 + NEUTRAL_LEVELS + HUES * 2;
const cache = new Map<string, Descriptor>();

function colourBin(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), v = max / 255, delta = max - min, s = max === 0 ? 0 : delta / max;
  if (v < 0.22) return 0; // black / very dark
  if (s < 0.18) return 1 + Math.min(NEUTRAL_LEVELS - 1, Math.floor(((v - 0.22) / 0.78) * NEUTRAL_LEVELS)); // grey -> white
  let h = 0;
  if (delta) {
    if (max === r) h = ((g - b) / delta) % 6; else if (max === g) h = (b - r) / delta + 2; else h = (r - g) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return 1 + NEUTRAL_LEVELS + Math.min(HUES - 1, Math.floor(h / (360 / HUES))) * 2 + (v > 0.65 && s > 0.45 ? 1 : 0);
}

export async function describeImage(file: string): Promise<Descriptor> {
  const cached = cache.get(file);
  if (cached) return cached;
  const { data } = await sharp(file).rotate().flatten({ background: '#ffffff' }).resize(SIZE, SIZE, { fit: 'cover', position: 'centre' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x: number, y: number) => (y * SIZE + x) * 3;

  // 1. Estimate the background colour from the image border and mark every pixel that differs from it as garment.
  const border: number[][] = [];
  for (let i = 0; i < SIZE; i++) for (const [x, y] of [[i, 0], [i, SIZE - 1], [0, i], [SIZE - 1, i]]) border.push([data[px(x, y)], data[px(x, y) + 1], data[px(x, y) + 2]]);
  const bg = [0, 1, 2].map((k) => border.map((c) => c[k]).sort((m, n) => m - n)[Math.floor(border.length / 2)]);
  const foreground = new Uint8Array(SIZE * SIZE);
  let foregroundCount = 0;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = px(x, y);
    if (Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]) > 24) { foreground[y * SIZE + x] = 1; foregroundCount++; }
  }
  const usable = foregroundCount > SIZE * SIZE * 0.04 && foregroundCount < SIZE * SIZE * 0.97; // otherwise: no clear background, use the whole picture

  // 2. Colour histogram of the garment pixels + silhouette occupancy grid.
  const colour = new Float32Array(COLOUR_BINS);
  const shape = new Float32Array(SHAPE_GRID * SHAPE_GRID);
  const gray = new Float32Array(SIZE * SIZE);
  let weightTotal = 0;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = px(x, y), r = data[i], g = data[i + 1], b = data[i + 2], on = usable ? foreground[y * SIZE + x] : 1;
    const dx = (x + 0.5) / SIZE - 0.5, dy = (y + 0.5) / SIZE - 0.5;
    const weight = usable ? on : Math.exp(-(dx * dx + dy * dy) / (2 * 0.32 * 0.32));
    if (weight) { colour[colourBin(r, g, b)] += weight; weightTotal += weight; }
    shape[Math.floor(y / (SIZE / SHAPE_GRID)) * SHAPE_GRID + Math.floor(x / (SIZE / SHAPE_GRID))] += on / ((SIZE / SHAPE_GRID) ** 2);
    gray[y * SIZE + x] = 0.299 * r + 0.587 * g + 0.114 * b;
  }
  for (let i = 0; i < colour.length; i++) colour[i] /= weightTotal || 1;

  // 3. Gradient-orientation histogram (edge/texture/shape cue) in a coarse grid.
  const edges = new Float32Array(GRID * GRID * ORIENTATIONS);
  for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) {
    const at = (xx: number, yy: number) => gray[yy * SIZE + xx];
    const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
    const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
    const magnitude = Math.hypot(gx, gy);
    if (magnitude < 8) continue;
    const angle = (Math.atan2(gy, gx) + Math.PI) % Math.PI; // unsigned orientation
    const bin = Math.min(ORIENTATIONS - 1, Math.floor((angle / Math.PI) * ORIENTATIONS));
    edges[(Math.floor(y / (SIZE / GRID)) * GRID + Math.floor(x / (SIZE / GRID))) * ORIENTATIONS + bin] += Math.min(magnitude, 400);
  }
  let norm = 0; for (const value of edges) norm += value * value;
  norm = Math.sqrt(norm) || 1; for (let i = 0; i < edges.length; i++) edges[i] /= norm;

  const descriptor = { colour, shape, edges };
  cache.set(file, descriptor);
  return descriptor;
}

/** Returns a 0-100 similarity percentage. */
export function compareDescriptors(a: Descriptor, b: Descriptor): number {
  let intersection = 0;
  for (let i = 0; i < a.colour.length; i++) intersection += Math.min(a.colour[i], b.colour[i]);
  let shapeDiff = 0;
  for (let i = 0; i < a.shape.length; i++) shapeDiff += Math.abs(a.shape[i] - b.shape[i]);
  const shape = Math.max(0, 1 - (shapeDiff / a.shape.length) * 2);
  let dot = 0;
  for (let i = 0; i < a.edges.length; i++) dot += a.edges[i] * b.edges[i];
  const score = 0.45 * intersection + 0.3 * shape + 0.25 * Math.max(0, dot);
  return Math.round(Math.max(0, Math.min(1, score)) ** 1.3 * 1000) / 10;
}

export async function localVisualSearch(queryFile: string, corpus: { id: string; source: 'wardrobe' | 'marketplace'; file: string }[]) {
  const query = await describeImage(queryFile);
  const matches: { id: string; source: 'wardrobe' | 'marketplace'; similarity: number }[] = [];
  for (const item of corpus) {
    try { matches.push({ id: item.id, source: item.source, similarity: compareDescriptors(query, await describeImage(item.file)) }); } catch { /* unreadable image: skip */ }
  }
  return matches.sort((a, b) => b.similarity - a.similarity);
}
