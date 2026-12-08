/**
 * Built-in, personalised fashion assistant (no external AI key needed).
 *
 * Everything here is computed from the signed-in user's own data: wardrobe (colour, season, occasion, how often
 * each piece was worn), saved outfits, calendar plans, style preferences, what they told the assistant earlier,
 * active marketplace listings and their latest order. Nothing is invented: if the data is not there, the reply says so.
 */
export type Piece = { id?: string; name: string; category: string; colour: string; season?: string; occasion?: string; wearCount?: number; size?: string; notes?: string; material?: string };
export type Listing = { id: string; name: string; price: number; category: string; colour: string; size: string; condition: string; imageUrl: string; sellerName?: string };
export type PersonalContext = {
  name: string;
  today: string; // YYYY-MM-DD
  wardrobe: Piece[];
  outfits: { name: string; occasion: string; itemNames: string[] }[];
  plans: { date: string; outfitName: string; notes?: string }[];
  listings: Listing[];
  lastOrder?: { number: string; status: string; date: string; total: number; items: string[] };
  stylePrefs: string[];
  history: string[]; // earlier messages written by this user (oldest first)
};

/* ------------------------------------------------------------------ helpers */
const COLOURS: Record<string, number | 'n'> = {
  black: 'n', white: 'n', grey: 'n', gray: 'n', beige: 'n', cream: 'n', ivory: 'n', navy: 'n', brown: 'n', tan: 'n', khaki: 'n', denim: 'n', charcoal: 'n', camel: 'n', silver: 'n', gold: 'n',
  red: 0, burgundy: 350, maroon: 350, orange: 30, rust: 20, peach: 25, yellow: 55, mustard: 48, olive: 90, green: 125, sage: 110, mint: 150, teal: 175, turquoise: 180, blue: 220, sky: 200, purple: 280, lavender: 270, lilac: 275, pink: 330, rose: 340, coral: 12,
};
const colourWords = Object.keys(COLOURS);
const normColour = (c: string) => (c || '').toLowerCase().replace('gray', 'grey');
const colourKey = (c: string): string | undefined => colourWords.find((w) => new RegExp(`\\b${w}\\b`, 'i').test(c || ''));
const hueOf = (c: string): number | 'n' | undefined => { const k = colourKey(c); return k ? COLOURS[k] : undefined; };
const isNeutral = (c: string) => hueOf(c) === 'n';

/** 0..1 — how well two colours sit together. Neutrals go with everything; otherwise use the colour wheel. */
export function harmony(a: string, b: string): number {
  const ha = hueOf(a), hb = hueOf(b);
  if (ha === undefined || hb === undefined) return 0.6;
  if (ha === 'n' || hb === 'n') return 0.9;
  let d = Math.abs(ha - hb); if (d > 180) d = 360 - d;
  if (d <= 15) return 0.8; // same family (tonal)
  if (d <= 60) return 0.7; // analogous
  if (d >= 150) return 0.65; // complementary
  if (d >= 90 && d <= 130) return 0.45;
  return 0.25; // clashing mid-distance pairs such as red+orange or pink+orange
}

type Slot = 'dress' | 'top' | 'bottom' | 'outer' | 'shoes' | 'other';
export function slotOf(p: { category: string; name: string }): Slot {
  const t = `${p.category} ${p.name}`.toLowerCase();
  if (/\bdress|jumpsuit|gown|kebaya|baju kurung\b/.test(t)) return 'dress';
  if (/\b(outer|jacket|coat|blazer|cardigan|parka|windbreaker|bomber)\w*/.test(t)) return 'outer';
  if (/\b(shoe|sneaker|loafer|boot|sandal|heel|footwear|trainer|slipper|flat)s?\b/.test(t)) return 'shoes';
  if (/\b(bottom|pant|trouser|jean|skirt|short|chino|legging|jogger|slack)s?\b/.test(t)) return 'bottom';
  if (/\b(top|shirt|tee|t-shirt|blouse|knit|sweater|hoodie|polo|tank|singlet|jersey|sweatshirt)s?\b/.test(t)) return 'top';
  return 'other';
}

const OCC_FORMALITY: Record<string, number> = { formal: 3, business: 2.5, party: 2, casual: 1, travel: 1, sport: 0 };
const detail = (p: Piece) => `${p.category} ${p.name} ${p.notes || ''} ${p.material || ''}`.toLowerCase();
/** Names like "O1", "T2" or "b1" tell the assistant nothing about the garment. */
export const isCodeName = (name: string) => /^[a-z]{0,2}\s?-?\d{1,3}$/i.test((name || '').trim());
function itemFormality(p: Piece): number {
  const t = detail(p);
  let byName = 1;
  if (/blazer|suit|oxford|loafer|heel|gown|slacks|tuxedo|dress shirt|derby/.test(t)) byName = 3;
  else if (/shirt|blouse|chino|trouser|dress|cardigan|skirt|knit|polo/.test(t)) byName = 2;
  else if (/hoodie|jogger|short|sandal|tee|t-shirt|sneaker|jean|tank|legging|trainer|jersey/.test(t)) byName = 0.8;
  const byOcc = p.occasion ? OCC_FORMALITY[p.occasion.toLowerCase()] : undefined;
  return byOcc === undefined ? byName : (byName + byOcc) / 2;
}
const COOL_SEASON = /winter|autumn|fall/i, WARM_SEASON = /summer|spring/i;

export type Opts = { occasion: string; season: string; vibe?: string; likedColours?: string[]; dislikedColours?: string[]; likedWords?: string[]; extra?: (p: Piece) => number };

/* ---- aesthetic directions: each one changes the scoring, so choosing a different one gives a different outfit ---- */
type VibeKey = 'minimalist' | 'tailoring' | 'mono' | 'smart' | 'nordic' | undefined;
const vibeKey = (v = ''): VibeKey => /minimal/i.test(v) ? 'minimalist' : /tailor/i.test(v) ? 'tailoring' : /mono/i.test(v) ? 'mono' : /smart/i.test(v) ? 'smart' : /nordic/i.test(v) ? 'nordic' : undefined;
export const VIBE_RULES: Record<string, string> = {
  minimalist: 'Neutral colours, solid pieces and no more than two colours in the whole outfit.',
  tailoring: 'Raises the dress level one step and prefers structured pieces (shirts, trousers, blazers, loafers) in a relaxed fit; sporty items such as shorts, hoodies and joggers are marked down.',
  mono: 'Keeps the whole outfit in one colour family (for example all black, or black, grey and white).',
  smart: 'Mixes one smarter piece (shirt, chinos, loafers) with one casual piece (tee, sneakers) for an elevated everyday look.',
  nordic: 'Soft, muted colours (beige, cream, grey, navy, olive, camel, white); bright colours and heavy black are marked down.',
};
const STRUCT = /blazer|trouser|slack|shirt|loafer|chino|cardigan|knit|oxford|blouse|skirt|derby/, ATHLETIC = /short|jersey|hoodie|jogger|tank|legging|sweatshirt|singlet/;
const MUTED = /beige|cream|grey|gray|navy|olive|camel|brown|white|sage|tan|khaki|ivory|charcoal/;
const family = (c: string) => /black|white|grey|gray|charcoal|silver/i.test(c) ? 'bw' : (colourKey(c) || c.toLowerCase());
const baseTarget = (o: Opts) => OCC_FORMALITY[o.occasion.toLowerCase()] ?? 1;
export function targetOf(o: Opts): number {
  const t = baseTarget(o), k = vibeKey(o.vibe);
  if (k === 'tailoring') return Math.min(3, t + 0.7);
  if (k === 'smart') return (t + 1.8) / 2;
  return t;
}
export type Combo = { items: Piece[]; score: number; missing: Slot[]; reasons: string[] };

function suitability(p: Piece, o: Opts): number {
  let s = 0;
  const target = targetOf(o);
  s += 2 - Math.abs(itemFormality(p) - target) * 1.1;
  if (p.occasion && p.occasion.toLowerCase() === o.occasion.toLowerCase()) s += 1.5;
  if (o.occasion.toLowerCase() === 'sport' && !/sport|gym|run|train|jersey|jogger|legging/i.test(`${p.occasion} ${p.name}`)) s -= 1.5;
  if (p.season) {
    if (p.season.toLowerCase() === o.season.toLowerCase()) s += 2;
    else if (/all/i.test(p.season) || /all/i.test(o.season)) s += 1;
    else if ((COOL_SEASON.test(p.season) && WARM_SEASON.test(o.season)) || (WARM_SEASON.test(p.season) && COOL_SEASON.test(o.season))) s -= 2.5;
  }
  const c = normColour(p.colour);
  if (o.likedColours?.some((x) => c.includes(x))) s += 1.5;
  if (o.dislikedColours?.some((x) => c.includes(x))) s -= 3;
  if (o.likedWords?.some((w) => w.length > 3 && `${p.name} ${p.category}`.toLowerCase().includes(w))) s += 1;
  const vk = vibeKey(o.vibe), dt = detail(p);
  if (vk === 'minimalist') s += isNeutral(c) ? 0.8 : -0.8;
  else if (vk === 'tailoring') s += (STRUCT.test(dt) ? 1 : 0) - (ATHLETIC.test(dt) ? 1.5 : 0);
  else if (vk === 'mono') s += /black|white|grey|gray|charcoal/.test(c) ? 0.5 : 0;
  else if (vk === 'smart') s += (STRUCT.test(dt) ? 0.5 : 0) - (ATHLETIC.test(dt) ? 0.8 : 0);
  else if (vk === 'nordic') s += MUTED.test(c) ? 1 : /black/.test(c) ? -0.5 : -1;
  s += o.extra ? o.extra(p) : 0;
  if ((p.wearCount ?? 0) === 0) s += 0.4; // give unworn pieces a turn (sustainability)
  else s -= Math.min(0.6, (p.wearCount ?? 0) * 0.05);
  return s;
}

/** All sensible outfits from the wardrobe, best first. Each one lists what is missing and why pieces were chosen. */
export function composeOutfits(items: Piece[], o: Opts): Combo[] {
  const by = (slot: Slot) => items.filter((i) => slotOf(i) === slot).map((i) => ({ i, s: suitability(i, o) })).sort((a, b) => b.s - a.s).slice(0, 8);
  const dresses = by('dress'), tops = by('top'), bottoms = by('bottom'), outers = by('outer'), shoes = by('shoes');
  const needLayer = COOL_SEASON.test(o.season) || /business|formal/i.test(o.occasion);
  const combos: Combo[] = [];
  const bases: { parts: { i: Piece; s: number }[]; missing: Slot[] }[] = [];
  for (const d of dresses) bases.push({ parts: [d], missing: [] });
  if (tops.length && bottoms.length) for (const t of tops) for (const b of bottoms) bases.push({ parts: [t, b], missing: [] });
  else if (tops.length) for (const t of tops) bases.push({ parts: [t], missing: ['bottom'] });
  else if (bottoms.length) for (const b of bottoms) bases.push({ parts: [b], missing: ['top'] });
  for (const base of bases) {
    for (const sh of (shoes.length ? shoes : [undefined])) {
      for (const ou of (outers.length && needLayer ? outers : outers.length ? [undefined, ...outers.slice(0, 2)] : [undefined])) {
        const parts = [...base.parts, ...(sh ? [sh] : []), ...(ou ? [ou] : [])];
        const list = parts.map((p) => p.i);
        let score = parts.reduce((a, p) => a + p.s, 0);
        for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) score += (harmony(list[x].colour, list[y].colour) - 0.5) * 3;
        const coloured = list.filter((p) => !isNeutral(p.colour));
        if (coloured.length > 2) score -= 2 * (coloured.length - 2);
        const vk = vibeKey(o.vibe), fams = new Set(list.map((p) => family(p.colour)));
        if (vk === 'minimalist') score += fams.size <= 2 ? 1 : fams.size > 3 ? -1 : 0;
        else if (vk === 'mono') score += fams.size <= 1 ? 2.5 : fams.size === 2 ? 0.5 : -1.5 * (fams.size - 2);
        else if (vk === 'smart') score += list.some((p) => itemFormality(p) >= 2) && list.some((p) => itemFormality(p) <= 1.3) ? 1.2 : 0;
        const missing: Slot[] = [...base.missing, ...(sh ? [] : ['shoes' as Slot]), ...(needLayer && !ou ? ['outer' as Slot] : [])];
        score -= missing.length * 1.2;
        if (ou) score += needLayer ? 1 : -0.3;
        combos.push({ items: list, score, missing, reasons: [] });
      }
    }
  }
  combos.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  return combos.filter((c) => { const k = c.items.map((i) => i.id || i.name).sort().join('|'); if (seen.has(k)) return false; seen.add(k); return true; }).map((c) => ({ ...c, reasons: explain(c, o) }));
}

function explain(c: Combo, o: Opts): string[] {
  const r: string[] = [];
  const target = targetOf(o);
  const vn = vibeNote(o.vibe, c.items); if (vn) r.push(vn);
  const fits = c.items.filter((i) => Math.abs(itemFormality(i) - target) <= 0.8);
  if (fits.length) r.push(`${fits.map((i) => i.name).join(', ')} ${fits.length > 1 ? 'are' : 'is'} at the right dress level for a ${o.occasion.toLowerCase()} occasion.`);
  const neutrals = c.items.filter((i) => isNeutral(i.colour)), bright = c.items.filter((i) => !isNeutral(i.colour) && hueOf(i.colour) !== undefined);
  if (c.items.length > 1) {
    if (bright.length === 0) r.push('Every piece is a neutral colour, so the outfit matches easily and is simple to repeat.');
    else if (bright.length === 1) r.push(`${bright[0].name} (${normColour(bright[0].colour)}) is the one colour accent; the ${neutrals.length ? 'neutral' : 'other'} pieces keep it balanced.`);
    else r.push(`The ${bright.map((b) => normColour(b.colour)).join(' and ')} pieces are close enough on the colour wheel to look intentional.`);
  }
  const seasonOk = c.items.filter((i) => i.season && (i.season.toLowerCase() === o.season.toLowerCase() || /all/i.test(i.season)));
  if (o.season && seasonOk.length === c.items.length) r.push(`All pieces are tagged for ${/all/i.test(o.season) ? 'any season' : o.season.toLowerCase()}.`);
  const unworn = c.items.filter((i) => (i.wearCount ?? 0) === 0);
  if (unworn.length) r.push(`${unworn.map((i) => i.name).join(', ')} ${unworn.length > 1 ? 'have' : 'has'} not been worn yet, so this gets more use out of what you own.`);
  return r;
}

function vibeNote(vibe: string | undefined, items: Piece[]): string {
  const k = vibeKey(vibe); if (!k || !items.length) return '';
  const fams = new Set(items.map((p) => family(p.colour)));
  const label = (vibe || '').trim();
  let met = true, why = '';
  if (k === 'minimalist') { met = fams.size <= 2 && items.every((p) => isNeutral(p.colour)); why = fams.size > 2 ? `it uses ${fams.size} colours` : 'not every piece is a neutral'; }
  else if (k === 'mono') { met = fams.size <= 1; why = `it uses ${fams.size} colour families`; }
  else if (k === 'tailoring') { met = items.some((p) => STRUCT.test(detail(p))) && !items.some((p) => ATHLETIC.test(detail(p))); why = 'your wardrobe has few structured pieces'; }
  else if (k === 'smart') { met = items.some((p) => itemFormality(p) >= 2) && items.some((p) => itemFormality(p) <= 1.3); why = 'the pieces are all at the same dress level'; }
  else if (k === 'nordic') { met = items.every((p) => MUTED.test(normColour(p.colour))); why = 'some colours are not muted'; }
  return `${label}: ${VIBE_RULES[k]} ${met ? 'This outfit follows that rule.' : `This outfit only partly follows it because ${why}.`}`;
}

/** Honest check of a finished outfit against the occasion and season. */
export function assess(c: Combo, o: Opts): { fit: 'good' | 'partial' | 'poor'; warnings: string[]; weakSlots: Slot[] } {
  const t = targetOf(o), warnings: string[] = [], weakSlots: Slot[] = [], oc = o.occasion.toLowerCase();
  for (const i of c.items) {
    const f = itemFormality(i); let bad = false;
    if (f < t - 1) { warnings.push(`${i.name} is too casual for a ${oc} occasion.`); bad = true; }
    else if (f > t + 1.3) { warnings.push(`${i.name} is more formal than a ${oc} occasion needs.`); bad = true; }
    if (i.season && !/all/i.test(i.season) && !/all/i.test(o.season) && ((COOL_SEASON.test(i.season) && WARM_SEASON.test(o.season)) || (WARM_SEASON.test(i.season) && COOL_SEASON.test(o.season)))) { warnings.push(`${i.name} is tagged for ${i.season.toLowerCase()}, not ${o.season.toLowerCase()}.`); bad = true; }
    if (o.dislikedColours?.some((x) => normColour(i.colour).includes(x))) { warnings.push(`${i.name} is a colour you said you avoid.`); bad = true; }
    if (bad) weakSlots.push(slotOf(i));
  }
  return { fit: warnings.length === 0 ? 'good' : warnings.length === 1 ? 'partial' : 'poor', warnings, weakSlots };
}

const SLOT_RE: Record<string, RegExp> = { top: /top|shirt|tee|blouse|knit|sweater|hoodie|polo/i, bottom: /bottom|pant|trouser|jean|skirt|short|chino/i, shoes: /shoe|sneaker|loafer|boot|sandal|heel/i, outer: /outer|jacket|coat|blazer|cardigan/i, dress: /dress/i, other: /./ };
const slotName = (s: Slot) => ({ top: 'a top', bottom: 'bottoms', shoes: 'shoes', outer: 'a jacket or cardigan', dress: 'a dress', other: 'an accessory' })[s];

/** Pre-loved marketplace pieces that would fill the gaps and match the colours already chosen. */
export function listingsFor(missing: Slot[], anchors: Piece[], listings: Listing[], prefs: ParsedPrefs, limit = 3, opts?: Opts): Listing[] {
  const picked: Listing[] = [];
  const colours = anchors.map((a) => a.colour);
  for (const slot of missing) {
    const pool = listings.filter((l) => SLOT_RE[slot].test(`${l.category} ${l.name}`) && !picked.some((p) => p.id === l.id)
      && !(opts?.extra && opts.extra({ category: l.category, name: l.name, colour: l.colour }) <= -1.5)
      && (!prefs.budget || l.price <= prefs.budget) && !prefs.dislikedColours.some((c) => normColour(l.colour).includes(c)));
    const scored = pool.map((l) => {
      let s = [...colours, ...picked.map((p) => p.colour)].reduce((a, c) => a + harmony(c, l.colour), 0) / Math.max(1, colours.length + picked.length);
      if (opts) s += (1 - Math.min(1.5, Math.abs(itemFormality({ category: l.category, name: l.name, colour: l.colour }) - targetOf(opts))) / 1.5) * 0.5 + (opts.extra ? opts.extra({ category: l.category, name: l.name, colour: l.colour }) * 0.15 : 0);
      if (prefs.size && l.size && l.size.toLowerCase() === prefs.size) s += 0.3;
      if (prefs.likedColours.some((c) => normColour(l.colour).includes(c))) s += 0.3;
      return { l, s };
    }).sort((a, b) => b.s - a.s);
    if (scored[0]) picked.push(scored[0].l);
  }
  return picked.slice(0, limit);
}

/* ------------------------------------------------------- what the user told us */
export type ParsedPrefs = { likedColours: string[]; dislikedColours: string[]; likedWords: string[]; size?: string; budget?: number; notes: string[] };

export function parsePrefs(stylePrefs: string[], history: string[]): ParsedPrefs {
  const p: ParsedPrefs = { likedColours: [], dislikedColours: [], likedWords: [], notes: [] };
  const add = (arr: string[], v: string) => { if (v && !arr.includes(v)) arr.push(v); };
  const colours = (text: string) => colourWords.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(text)).map(normColour);
  for (const s of stylePrefs) { colours(s).forEach((c) => add(p.likedColours, c)); const w = s.toLowerCase().trim(); if (w) add(p.likedWords, w); }
  for (const raw of history) {
    const text = raw.toLowerCase();
    const cut = (v: string) => v.split(/\b(?:and|but)\s+(?:i\s+)?(?:really\s+)?(?:hate|dislike|avoid|never|don'?t|do not|like|love|prefer)\b/)[0];
    for (const m0 of text.matchAll(/\bi (?:really )?(?:like|love|prefer|enjoy|usually wear|always wear)\s+([^.!?\n]+)/g)) { const m = [m0[0], cut(m0[1])]; colours(m[1]).forEach((c) => add(p.likedColours, c)); m[1].split(/,| and /).map((x) => x.trim()).filter((x) => x.length > 2 && x.length < 30).forEach((x) => add(p.likedWords, x)); add(p.notes, `likes ${m[1].trim().slice(0, 50)}`); }
    for (const m0 of text.matchAll(/(?:\bi|\band i|\bbut i|\band|\bbut) (?:really )?(?:hate|dislike|avoid|do not like|don't like|dont like|never wear)\s+([^.!?\n]+)/g)) { const m = [m0[0], cut(m0[1])]; colours(m[1]).forEach((c) => { add(p.dislikedColours, c); p.likedColours = p.likedColours.filter((x) => x !== c); }); add(p.notes, `avoids ${m[1].trim().slice(0, 50)}`); }
    const size = /\b(?:my )?size (?:is )?(xxs|xs|xxl|xl|s|m|l|\d{2})\b/.exec(text) || /\bi(?:'m| am) (?:a )?(xxs|xs|xxl|xl|s|m|l)\b/.exec(text);
    if (size) p.size = size[1];
    const budget = /\bbudget(?: is| of| around| about)?\s*(?:rm|\$|usd|myr)?\s*(\d{2,4})\b/.exec(text);
    if (budget) p.budget = Number(budget[1]);
  }
  p.likedColours = p.likedColours.filter((c) => !p.dislikedColours.includes(c));
  return p;
}

/* ------------------------------------------------------------------ the chat */
const label = (p: Piece) => `${p.name}${p.colour ? ` (${normColour(p.colour)})` : ''}`;
const money = (n: number) => `$${Number(n).toFixed(n % 1 ? 2 : 0)}`;
const dayName = (ymd: string, today: string) => {
  const diff = Math.round((Date.parse(ymd) - Date.parse(today)) / 86400000);
  if (diff === 0) return 'today'; if (diff === 1) return 'tomorrow';
  return new Date(ymd + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
};

const occasions: { test: RegExp; title: string; advice: string; palette: string; occasion: string }[] = [
  { test: /\b(interview|job|presentation|corporate|business|meeting|office|work)\b/, title: 'work / interview', advice: 'Go for a clean, structured look: a collared shirt or fine knit, tailored trousers or a knee-length skirt, and closed, polished shoes. Keep accessories minimal.', palette: 'navy, white, grey, beige', occasion: 'Business' },
  { test: /\b(wedding|formal|gala|dinner|ceremony|graduation|convocation|banquet)\b/, title: 'a formal event', advice: 'Choose a tailored or flowing look in a refined fabric. Avoid all-white at weddings and finish with dressy shoes and one statement accessory.', palette: 'deep tones, black, navy, jewel colours', occasion: 'Formal' },
  { test: /\b(date|romantic|anniversary|night out|clubbing|bar)\b/, title: 'a date / evening out', advice: 'Pick one standout piece and keep everything else simple. Shoes you can walk in beat shoes that hurt.', palette: 'black, burgundy, soft neutrals', occasion: 'Party' },
  { test: /\b(party|birthday|celebration|festival|concert)\b/, title: 'a party', advice: 'Have fun with texture or a bolder colour and balance it with a simple base. Bring a light layer in case the venue is air-conditioned.', palette: 'one bold accent on a neutral base', occasion: 'Party' },
  { test: /\b(gym|sport|workout|run|running|yoga|hiking|hike|exercise)\b/, title: 'active wear', advice: 'Wear breathable, stretchy, moisture-wicking fabrics with a supportive fit and proper trainers. Avoid heavy cotton in humid weather.', palette: 'dark or neutral basics', occasion: 'Sport' },
  { test: /\b(beach|island|seaside|snorkel|swim)\b/, title: 'a beach day', advice: 'Wear light, quick-drying cotton or linen in light colours, with sandals or slip-on shoes you do not mind getting sandy. Bring a hat, sunglasses and sunscreen, plus a thin shirt for the sun and the evening breeze.', palette: 'white, sky blue, sand, light green', occasion: 'Travel' },
  { test: /\b(travel|trip|holiday|vacation|flight|airport|tour)\b/, title: 'travel / holiday', advice: 'Pack a few mix-and-match pieces in two or three colours, wrinkle-resistant fabrics, one light layer and comfortable walking shoes.', palette: 'two or three coordinating colours', occasion: 'Travel' },
  { test: /\b(casual|everyday|weekend|school|campus|class|hang ?out|shopping|brunch|coffee|mall)\b/, title: 'everyday casual', advice: 'Keep it relaxed but intentional: a well-fitting tee or shirt, comfortable bottoms and clean sneakers. One small accent keeps it from looking plain.', palette: 'neutrals plus one accent', occasion: 'Casual' },
];

function pickSeason(text: string): string { if (/\b(rain|monsoon|cold|winter|cool)\b/.test(text)) return 'Winter'; if (/\b(hot|humid|summer|sunny|warm|beach|malaysia)\b/.test(text)) return 'Summer'; return 'All-Season'; }

function outfitLine(ctx: PersonalContext, prefs: ParsedPrefs, occasion: string, season: string): string {
  if (!ctx.wardrobe.length) return `\n\nYour digital wardrobe is empty, so I cannot pick your own pieces yet.${marketLine(ctx, prefs, ['top', 'bottom', 'shoes'], [])}`;
  const best = composeOutfits(ctx.wardrobe, { occasion, season, likedColours: prefs.likedColours, dislikedColours: prefs.dislikedColours, likedWords: prefs.likedWords })[0];
  if (!best) return `\n\nNone of your ${ctx.wardrobe.length} catalogued piece(s) form an outfit by themselves yet.${marketLine(ctx, prefs, ['top', 'bottom', 'shoes'], [])}`;
  const gaps = best.missing.length ? ` You do not have ${best.missing.map(slotName).join(' or ')} catalogued for this.${marketLine(ctx, prefs, best.missing, best.items)}` : '';
  return `\n\nFrom your wardrobe I would wear: ${best.items.map(label).join(' + ')}. ${best.reasons.slice(0, 2).join(' ')}${gaps}`;
}
function marketLine(ctx: PersonalContext, prefs: ParsedPrefs, missing: Slot[], anchors: Piece[]): string {
  const found = listingsFor(missing, anchors, ctx.listings, prefs, 3);
  return found.length ? ` Pre-loved options on the marketplace that go with it: ${found.map((l) => `${l.name} (${normColour(l.colour)}, size ${l.size}, ${money(l.price)})`).join('; ')}.` : '';
}


/* ------------------------------------------- real-life situations ("tomorrow 6pm at Penang beach, play and take photos") */
type Situation = { day?: string; time?: string; part?: 'morning' | 'afternoon' | 'evening' | 'night'; place?: string; venue?: string; activities: string[]; weather?: 'hot' | 'rain' | 'cold' };
const VENUES: { key: string; test: RegExp; label: string; occasion: string; outdoor?: boolean }[] = [
  { key: 'wedding', test: /\b(wedding|ceremony|convocation|graduation|banquet|gala)\b/, label: 'a formal event', occasion: 'Formal' },
  { key: 'office', test: /\b(interview|office|meeting|presentation|(?:for|to|at) work)\b/, label: 'work / an interview', occasion: 'Business' },
  { key: 'beach', test: /\b(beach|island|seaside|snorkel\w*|coast)\b/, label: 'the beach', occasion: 'Travel', outdoor: true },
  { key: 'hike', test: /\b(hik(?:e|ing)|trek\w*|trail|waterfall|jungle|mountain|camp(?:ing)?)\b/, label: 'a hike', occasion: 'Sport', outdoor: true },
  { key: 'date', test: /\b(date|anniversary|romantic)\b/, label: 'a date', occasion: 'Party' },
  { key: 'night', test: /\b(concert|festival|party|club|night out|birthday)\b/, label: 'a party / night out', occasion: 'Party' },
  { key: 'dinner', test: /\b(dinner|restaurant|lunch)\b/, label: 'a meal out', occasion: 'Party' },
  { key: 'gym', test: /\b(gym|workout|yoga|running|exercise)\b/, label: 'a workout', occasion: 'Sport' },
  { key: 'trip', test: /\b(airport|flight|trip|travel|holiday|vacation|sightseeing|tour)\b/, label: 'a trip', occasion: 'Travel', outdoor: true },
  { key: 'campus', test: /\b(school|campus|class|lecture|university|uni)\b/, label: 'campus', occasion: 'Casual' },
  { key: 'mall', test: /\b(mall|shopping|market|pasar)\b/, label: 'shopping', occasion: 'Casual' },
  { key: 'cafe', test: /\b(cafe|coffee|brunch|hang ?out)\b/, label: 'a cafe', occasion: 'Casual' },
];
const NOT_PLACES = new Set(['the', 'a', 'an', 'my', 'our', 'work', 'school', 'class', 'office', 'home', 'tomorrow', 'today', 'tonight', 'night', 'evening', 'morning', 'afternoon', 'this', 'that', 'there', 'here', 'party', 'gym', 'campus', 'beach', 'mall', 'trip', 'holiday', 'date', 'dinner', 'lunch', 'brunch', 'event', 'wedding', 'interview', 'meeting', 'airport', 'weekend', 'summer', 'play', 'take', 'have', 'see', 'get', 'wear', 'build', 'with', 'some', 'good', 'when', 'what', 'go']);

/** Reads where / when / what from one or more messages; later messages override earlier ones. */
export function parseSituation(messages: string[]): Situation {
  const sit: Situation = { activities: [] };
  for (const raw of messages) {
    const t = raw.toLowerCase();
    const day = /\b(tomorrow|tonight|today|this weekend|weekend|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.exec(t); if (day) sit.day = day[1];
    const ap = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/.exec(t), h24 = /\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(t);
    if (ap || h24) {
      let hour = ap ? Number(ap[1]) % 12 + (ap[3] === 'pm' ? 12 : 0) : Number(h24![1]);
      sit.time = ap ? `${ap[1]}${ap[2] ? ':' + ap[2] : ''}${ap[3]}` : `${h24![1]}:${h24![2]}`;
      sit.part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 20 ? 'evening' : 'night';
      if (hour >= 12 && hour < 15 && !/\bpm\b/.test(t)) sit.part = 'afternoon';
    } else {
      const part = /\b(morning|afternoon|evening|sunset|night|tonight)\b/.exec(t);
      if (part) sit.part = part[1] === 'sunset' ? 'evening' : part[1] === 'tonight' ? 'night' : (part[1] as Situation['part']);
    }
    const venue = VENUES.find((v) => v.test.test(t)); if (venue) sit.venue = venue.key;
    const place = /\b([a-z]{3,}(?: [a-z]{3,})?)\s+(?:beach|island|waterfall|falls|hill|hills|mall|market|temple|park|lake|zoo|museum|resort)\b/.exec(t)?.[1] || /\b(?:to|in|at|visit(?:ing)?)\s+([a-z]{4,})\b/.exec(t)?.[1];
    if (place) { const words = place.split(' ').filter((w) => !NOT_PLACES.has(w) && !/^(at|to|in|and|the)$/.test(w)); if (words.length) sit.place = words.join(' '); }
    const acts = new Set(sit.activities);
    if (/\b(swim\w*|snorkel\w*|surf\w*|splash\w*|kayak\w*|water|jet ?ski)\b/.test(t) || (/\bplay(?:ing)?\b/.test(t) && /\b(beach|sea|island|water)\b/.test(`${t} ${sit.venue || ''}`))) acts.add('wet');
    if (/\bplay(?:ing)?\b/.test(t)) acts.add('play');
    if (/\b(photo\w*|picture\w*|pics?|selfie\w*|insta\w*|camera|photoshoot|vlog\w*)\b/.test(t)) acts.add('photos');
    if (/\b(walk\w*|stroll\w*|explor\w*|sightsee\w*)\b/.test(t)) acts.add('walk');
    if (/\b(eat\w*|seafood|food|hawker)\b/.test(t)) acts.add('eat');
    if (/\bdanc\w*\b/.test(t)) acts.add('dance');
    sit.activities = [...acts];
    if (/\b(summer|hot|humid|sunny|warm)\b/.test(t)) sit.weather = 'hot'; else if (/\b(rain\w*|monsoon|drizzle)\b/.test(t)) sit.weather = 'rain'; else if (/\b(cold|winter|freezing)\b/.test(t)) sit.weather = 'cold';
  }
  return sit;
}

const capital = (v: string) => v.replace(/\b[a-z]/g, (m) => m.toUpperCase());
const LIGHT = /white|cream|ivory|sky|yellow|mint|peach|pink|lilac|lavender|sage/, DARK = /black|navy|charcoal|brown|maroon|burgundy/;

function roleNote(p: Piece, sit: Situation): string {
  const c = normColour(p.colour), sl = slotOf(p), wet = sit.activities.includes('wet'), photos = sit.activities.includes('photos'), beach = sit.venue === 'beach';
  const hot = sit.weather === 'hot' || beach, golden = sit.part === 'evening';
  const n: string[] = [];
  if (LIGHT.test(c)) {
    if (hot) n.push('a light colour reflects the sun and keeps you cooler');
    if (photos) n.push('light colours stand out against sand and sea in photos');
    if (wet && sl === 'top' && /white|cream|ivory/.test(c)) n.push('white cotton can turn see-through when wet, so wear a dark swim top underneath or bring a spare');
  } else if (DARK.test(c)) {
    if (hot && !golden) n.push('dark colours soak up heat in strong sun');
    else if (hot) n.push('dark colours are fine once the sun is low');
    if (photos && beach) n.push('it makes a good strong contrast with the light sand');
  } else if (hueOf(c) !== 'n' && hueOf(c) !== undefined && photos) n.push('a colourful piece is the eye-catching part of a photo');
  if (wet && sl === 'bottom') n.push('shorts or quick-dry fabric are best for the water; long trousers or jeans stay wet and heavy');
  if (wet && sl === 'shoes') n.push('only wear this if it can get wet and sandy');
  return n.length ? ` - ${n.join('; ')}` : '';
}

function planReply(ctx: PersonalContext, prefs: ParsedPrefs, sit: Situation, variant: number, more: boolean): string {
  const venue = VENUES.find((v) => v.key === sit.venue);
  const occasion = venue?.occasion || 'Casual';
  const hot = sit.weather === 'hot' || sit.venue === 'beach';
  const season = sit.weather === 'rain' || sit.weather === 'cold' ? 'Winter' : hot ? 'Summer' : 'All-Season';
  const wet = sit.activities.includes('wet'), photos = sit.activities.includes('photos'), beach = sit.venue === 'beach', golden = sit.part === 'evening';
  const extra = (p: Piece) => {
    const t = detail(p), c = normColour(p.colour), sl = slotOf(p); let s = 0;
    if (beach) {
      if (sl === 'shoes') s += /sandal|slipper|slide|flip|slip-on/.test(t) ? 2 : -1.5;
      if (/jean|trouser|slack|blazer|loafer|boot|heel/.test(t)) s -= 2.5;
      if (/linen|cotton|nylon|quick/.test(t)) s += 0.5;
    }
    if (wet) { if (/jean|trouser|slack|blazer|wool|knit/.test(t)) s -= 2; if (/short|swim|quick|nylon/.test(t)) s += 1.2; }
    if (photos) { if (/white|cream|ivory|blue|sky|turquoise|coral|yellow|mint|sage|pink|peach|orange|teal|red/.test(c)) s += 1; if (beach && /beige|tan|khaki|camel|sand/.test(c)) s -= 1; if (beach && !golden && /black/.test(c)) s -= 0.3; }
    return s;
  };
  const opts: Opts = { occasion, season, likedColours: prefs.likedColours, dislikedColours: prefs.dislikedColours, likedWords: prefs.likedWords, extra };
  const when = [sit.day, sit.time ? `at ${sit.time}` : sit.part && !sit.day ? `in the ${sit.part}` : sit.part ? `(${sit.part})` : ''].filter(Boolean).join(' ');
  const where = sit.place && beach ? `${capital(sit.place)} beach` : sit.place ? `${capital(sit.place)}${venue ? ` (${venue.label})` : ''}` : venue?.label || '';
  const doing = [sit.activities.includes('wet') ? 'playing in the water' : sit.activities.includes('play') ? 'playing' : '', photos ? 'taking photos' : '', sit.activities.includes('walk') ? 'walking around' : '', sit.activities.includes('eat') ? 'eating' : '', sit.activities.includes('dance') ? 'dancing' : ''].filter(Boolean);
  const head = `${more ? 'Another option for' : 'For'} ${[when, where].filter(Boolean).join(', ')}${doing.length ? ` (${doing.join(' and ')})` : ''}:`;

  const tips: string[] = [];
  if (beach) tips.push('Choose light, breathable, quick-dry fabrics and sandals or slip-ons you do not mind getting sandy. Bring a hat, sunglasses and sunscreen, because UV is strong even when it looks cloudy.');
  else if (sit.venue === 'hike') tips.push('Wear quick-dry layers and shoes with good grip; avoid cotton jeans, which stay wet and heavy. Bring a light rain jacket.');
  else { const o = occasions.find((x) => x.occasion === occasion && venue && x.test.test(venue.key + ' ' + (sit.venue || ''))) || occasions.find((x) => x.occasion === occasion); if (o && venue) tips.push(o.advice); }
  if (sit.part === 'evening') tips.push(venue?.outdoor ? 'Around 6 to 7pm the light is soft and golden (sunset in Malaysia is roughly 7pm), which is ideal for photos, but the breeze picks up and mosquitoes come out, so bring a thin long-sleeve shirt or light cover-up.' : 'Evenings feel cooler, especially in air-conditioned places, so bring a thin layer.');
  else if (sit.part === 'afternoon' && venue?.outdoor) tips.push('The afternoon sun is at its harshest: wear light colours, a hat and sunscreen. Photos usually look better after about 5pm.');
  else if (sit.part === 'morning' && venue?.outdoor) tips.push('Mornings are cooler with soft light, but UV climbs quickly after about 10am, so put on sunscreen early.');
  else if (sit.part === 'night') tips.push('After dark it is cooler and damper, especially near the sea, so bring a layer.');
  if (wet) tips.push('You will get wet and sandy, so wear things you do not mind washing and pack a spare set of clothes and a towel.');
  if (photos) tips.push('For photos, solid colours look cleaner than busy patterns. White, light blue, coral, yellow or sage stand out against sand and sea; sand-coloured outfits blend into the beach. A light flowing layer adds movement.');
  if (sit.weather === 'rain') tips.push('Take a light water-resistant jacket and wear quick-drying fabrics.');

  let wardrobePart = '';
  const combos = ctx.wardrobe.length ? composeOutfits(ctx.wardrobe, opts) : [];
  const chosen = combos[Math.min(variant, Math.max(0, combos.length - 1))];
  const showAlternativeMissing = more && combos.length <= 1;
  if (!ctx.wardrobe.length) {
    const found = listingsFor(['top', 'bottom', 'shoes'], [], ctx.listings, prefs, 3, opts);
    wardrobePart = `\n\nYour digital wardrobe is empty, so I cannot pick your own pieces yet.${found.length ? ` Pre-loved options that would work: ${found.map((l) => `${l.name} (${normColour(l.colour)}, ${money(l.price)})`).join('; ')}.` : ''}`;
  } else if (!chosen) {
    wardrobePart = `\n\nNone of your ${ctx.wardrobe.length} catalogued piece(s) form a complete outfit for this yet.${marketLine(ctx, prefs, ['top', 'bottom', 'shoes'], [])}`;
  } else if (showAlternativeMissing) {
    const slots = (['top', 'bottom', 'shoes', 'outer'] as Slot[]).filter((x) => !ctx.wardrobe.some((w) => slotOf(w) === x) || x === 'outer' || x === 'shoes').filter((x, i, a) => a.indexOf(x) === i);
    const found = listingsFor(slots, ctx.wardrobe, ctx.listings, prefs, 4, opts);
    wardrobePart = `\n\nWith only ${ctx.wardrobe.length} piece${ctx.wardrobe.length > 1 ? 's' : ''} in your wardrobe there is just one complete combination (${chosen.items.map(label).join(' + ')}), so I cannot offer a truly different one yet.${found.length ? ` To get more options, these pre-loved pieces would go with what you own: ${found.map((l) => `${l.name} (${normColour(l.colour)}, size ${l.size}, ${money(l.price)})`).join('; ')}.` : ' Adding one more top or a light layer to your wardrobe would give you a second option.'}`;
  } else {
    const lines = chosen.items.map((p) => `- ${label(p)}${roleNote(p, sit)}`);
    const check = assess(chosen, opts);
    const missing = [...chosen.missing, ...check.weakSlots].filter((x, i, a) => a.indexOf(x) === i);
    const found = listingsFor(missing, chosen.items, ctx.listings, prefs, 3, opts);
    wardrobePart = `\n\nFrom your wardrobe I would wear:\n${lines.join('\n')}`
      + (check.warnings.length ? `\nHeads-up: ${check.warnings.join(' ')}` : '')
      + (chosen.missing.length ? `\nYou do not have ${chosen.missing.map(slotName).join(' or ')} catalogued for this.` : '')
      + (found.length ? `\nPre-loved pieces that would complete it: ${found.map((l) => `${l.name} (${normColour(l.colour)}, size ${l.size}, ${money(l.price)})`).join('; ')}.` : '')
      + (chosen.items.some((p) => isCodeName(p.name)) ? `\nTip: some of your items are named "${chosen.items.filter((p) => isCodeName(p.name)).map((p) => p.name).join('", "')}". Rename them (for example "Black drawstring shorts") in Wardrobe Management so I can judge the style and fabric better.` : '');
  }
  const ask = !more && !doing.length && beach ? '\n\nWill you swim or play in the water, or mainly take photos? Tell me and I will adjust.' : !more && !sit.time && venue?.outdoor ? '\n\nWhat time will you be there? The light and heat change what works best.' : '\n\nAsk for "other suggestions" and I will give you another option.';
  const noShoeListing = beach && !more && ctx.wardrobe.length > 0 && !ctx.wardrobe.some((w) => slotOf(w) === 'shoes' && /sandal|slipper|slide|flip|slip-on/.test(detail(w))) && !ctx.listings.some((l) => slotOf(l) === 'shoes' && extra({ category: l.category, name: l.name, colour: l.colour }) > -1.5);
  const shoeHint = noShoeListing ? '\nFor the beach you also need sandals or slip-ons; none are listed on the marketplace right now, so look for quick-dry sandals.' : '';
  return `${head}${more ? '' : '\n'}${(more ? [] : tips).map((x) => `- ${x}`).join('\n')}${wardrobePart}${shoeHint}${ask}`;
}

export function localStylistReply(message: string, ctx: PersonalContext): string {
  const text = message.toLowerCase().trim();
  const prefs = parsePrefs(ctx.stylePrefs, [...ctx.history, message]);
  const wardrobe = ctx.wardrobe;
  const first = (ctx.name || '').split(' ')[0];
  const recent = `${ctx.history.slice(-2).join(' ')} ${text}`.toLowerCase();
  const own = parseSituation([text]);
  const hasSituation = !!own.venue || (own.activities.length > 0 && /\b(go|going|trip|visit|wear|outfit|dress|look)\b/.test(text));

  // greetings / thanks
  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(text) && text.length < 30) {
    const next = ctx.plans.filter((p) => p.date >= ctx.today).sort((a, b) => a.date.localeCompare(b.date))[0];
    return `Hi ${first}! ${next ? `You have "${next.outfitName}" planned for ${dayName(next.date, ctx.today)}. ` : ''}${wardrobe.length ? `I can see ${wardrobe.length} piece${wardrobe.length > 1 ? 's' : ''} in your wardrobe` : 'Your wardrobe is still empty'}${ctx.outfits.length ? ` and ${ctx.outfits.length} saved outfit${ctx.outfits.length > 1 ? 's' : ''}` : ''}. Tell me where you are going or what you need and I will build an outfit around it.`;
  }
  if (/^(thanks|thank you|ok|okay|great|nice|cool)\b/.test(text) && text.length < 30) return 'You are welcome! Ask me anything else about outfits, colours, care or finding pre-loved pieces.';

  // what can you do / photos
  if (/\b(photo|photos|picture|pictures|image|images|pic|pics|upload)\b/.test(text) && /\b(see|view|look|send|have|show|read|analy[sz]e|upload|can you)\b/.test(text))
    return 'I cannot look at photos inside this chat. I can see the details you saved for each wardrobe item (name, category, colour, season, occasion and how often you wore it). To find look-alikes of a photo, open Similarity Search and upload it there; it compares it with your wardrobe and the marketplace.';
  if (/\b(what can you do|who are you|help me|how do you work|what do you know)\b/.test(text) && !/know about me/.test(text))
    return `I am your PerStyle stylist. I work from your own data: your ${wardrobe.length} wardrobe piece(s), saved outfits, calendar plans, style preferences and what you tell me. Ask things like "what should I wear tomorrow", "what colours do I own most", "what am I missing", "find me a black jacket under 60" or "where is my order".`;

  // memory
  if (/\b(what do you know about me|my preferences|remember(ed)? about me|about me)\b/.test(text)) {
    const bits = [prefs.likedColours.length && `you like ${prefs.likedColours.join(', ')}`, prefs.dislikedColours.length && `you avoid ${prefs.dislikedColours.join(', ')}`, prefs.size && `your size is ${prefs.size.toUpperCase()}`, prefs.budget && `your budget is about ${money(prefs.budget)}`, ctx.stylePrefs.length && `your profile style is ${ctx.stylePrefs.join(', ')}`].filter(Boolean);
    return bits.length ? `From your profile and what you told me: ${bits.join('; ')}. I use this when I suggest outfits and marketplace pieces. Tell me more (for example "I like navy" or "my size is M") and I will remember it.` : 'I do not know your preferences yet. Tell me things like "I like navy and beige", "I avoid red", "my size is M" or "my budget is 80" and I will use them in my suggestions.';
  }
  const stating = /^(i (?:really )?(?:like|love|prefer|hate|dislike|avoid|usually wear|always wear|never wear)|my size|i am (?:a )?(?:size )?(?:xs|s|m|l|xl)|i'm (?:a )?(?:xs|s|m|l|xl)|my budget)/.test(text);
  if (stating) {
    const bits = [prefs.likedColours.length && `liked colours: ${prefs.likedColours.join(', ')}`, prefs.dislikedColours.length && `colours to avoid: ${prefs.dislikedColours.join(', ')}`, prefs.size && `size ${prefs.size.toUpperCase()}`, prefs.budget && `budget ${money(prefs.budget)}`].filter(Boolean);
    return `Noted! ${bits.length ? `I will keep in mind (${bits.join('; ')}). ` : ''}Ask me for an outfit or a marketplace suggestion and I will use it.`;
  }

  // follow-up: "any other suggestions?" repeats the latest situation with the next-best option
  if (/\b(other|another|more|different|else|alternative)\b.*\b(suggestion|suggestions|option|options|idea|ideas|outfit|outfits|look|looks)\b|\bwhat else\b|\banything else\b|\bany other\b/.test(text) && !hasSituation) {
    const past = parseSituation(ctx.history.slice(-4));
    if (past.venue || past.activities.length) return planReply(ctx, prefs, past, 1, true);
    return 'Tell me first where you are going or the occasion (for example "beach tomorrow at 6pm" or "job interview") and then I can suggest options and alternatives.';
  }

  // calendar / plans
  if (!hasSituation && /\b(tomorrow|today|tonight|this week|next week|planned|plan|calendar|schedule)\b/.test(text) && /\b(wear|outfit|plan|planned|calendar|schedule|have)\b/.test(text)) {
    const upcoming = ctx.plans.filter((p) => p.date >= ctx.today).sort((a, b) => a.date.localeCompare(b.date));
    const wanted = /tomorrow/.test(text) ? upcoming.filter((p) => dayName(p.date, ctx.today) === 'tomorrow') : /today|tonight/.test(text) ? upcoming.filter((p) => p.date === ctx.today) : upcoming.slice(0, 5);
    if (wanted.length) return `From your calendar: ${wanted.map((p) => `${dayName(p.date, ctx.today)} - "${p.outfitName}"${p.notes ? ` (${p.notes})` : ''}`).join('; ')}.`;
    if (/tomorrow|today|tonight/.test(text)) {
      const o = occasions.find((x) => x.test.test(text));
      return `You have no outfit planned for ${/tomorrow/.test(text) ? 'tomorrow' : 'today'} yet. What is the occasion? ${o ? '' : 'For example work, a date or a casual day out, and I will suggest one from your wardrobe.'}${o ? outfitLine(ctx, prefs, o.occasion, pickSeason(text)) : ''}`;
    }
    return 'Your calendar has no upcoming outfits yet. Plan one in Calendar Planning, or tell me the occasion and I will suggest it.';
  }

  // wardrobe analysis
  if (/\b(what|which)\b.*\b(do i (have|own)|in my (closet|wardrobe))\b|\bmy (wardrobe|closet|clothes)\b|\bhow many\b.*\b(items|pieces|clothes|tops|bottoms|shoes)\b/.test(text) && !/\b(missing|need|lack)\b/.test(text) && !/colou?r/.test(text)) {
    if (!wardrobe.length) return 'Your digital wardrobe is empty at the moment. Add pieces in Wardrobe Management and I can build outfits from them.';
    const counts: Record<string, number> = {};
    wardrobe.forEach((p) => { const k = slotOf(p); counts[k] = (counts[k] || 0) + 1; });
    const parts = Object.entries(counts).map(([k, v]) => `${v} ${k === 'other' ? 'other' : k}${v > 1 && k !== 'other' ? 's' : ''}`).join(', ');
    return `You have ${wardrobe.length} item${wardrobe.length > 1 ? 's' : ''} (${parts}): ${wardrobe.slice(0, 12).map(label).join(', ')}.`;
  }
  if (/\b(colou?rs?)\b.*\b(most|own|have|wardrobe)\b|\bmost (common|worn) colou?r\b/.test(text) && /\b(my|i|own|have|wardrobe)\b/.test(text) && !/\b(go|match|pair)\b/.test(text)) {
    if (!wardrobe.length) return 'There is nothing in your wardrobe yet, so I cannot count colours. Add a few pieces first.';
    const tally: Record<string, number> = {};
    wardrobe.forEach((p) => { const k = colourKey(p.colour) || p.colour.toLowerCase(); tally[k] = (tally[k] || 0) + 1; });
    const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
    const neutralCount = wardrobe.filter((p) => isNeutral(p.colour)).length;
    return `Your colours: ${sorted.map(([c, n]) => `${c} (${n})`).join(', ')}. ${neutralCount / wardrobe.length >= 0.6 ? 'Mostly neutrals, which makes mixing easy; one or two accent colours would add variety.' : 'You have a lot of colour; a few neutral basics would make the outfits easier to combine.'}`;
  }
  if (/\b(missing|need to buy|lack|gaps?|what should i buy|what do i need|complete my wardrobe)\b/.test(text)) {
    if (!wardrobe.length) return `Your wardrobe is empty, so everything is missing. A good start is two tops, two bottoms, one jacket and one pair of versatile shoes.${marketLine(ctx, prefs, ['top', 'bottom', 'shoes'], [])}`;
    const have = new Set(wardrobe.map(slotOf));
    const want: Slot[] = (['top', 'bottom', 'shoes', 'outer'] as Slot[]).filter((s) => !have.has(s));
    const thin = (['top', 'bottom'] as Slot[]).filter((s) => have.has(s) && wardrobe.filter((p) => slotOf(p) === s).length < 3);
    if (!want.length && !thin.length) return 'Your wardrobe covers tops, bottoms, shoes and layers. Look at the colours and occasions instead: ask "what colours do I own most" to see what to balance.';
    return `${want.length ? `You have no ${want.map(slotName).join(' or ')}. ` : ''}${thin.length ? `You only have a few ${thin.join('s and ')}s, so outfits will repeat. ` : ''}${marketLine(ctx, prefs, [...want, ...thin], wardrobe)}`.trim();
  }
  if (/\b(least worn|never worn|not worn|unworn|most worn|wear more|haven't worn|havent worn)\b/.test(text)) {
    if (!wardrobe.length) return 'Your wardrobe is empty, so there is nothing to compare yet.';
    const unworn = wardrobe.filter((p) => !p.wearCount);
    if (/most worn/.test(text)) { const top = [...wardrobe].sort((a, b) => (b.wearCount || 0) - (a.wearCount || 0))[0]; return top.wearCount ? `Your most worn piece is ${label(top)}, worn ${top.wearCount} time${top.wearCount > 1 ? 's' : ''}.` : 'You have not recorded any wears yet.'; }
    return unworn.length ? `You have not worn ${unworn.slice(0, 6).map(label).join(', ')}${unworn.length > 6 ? ` and ${unworn.length - 6} more` : ''} yet. Plan them into an outfit before buying anything new.` : 'Every piece in your wardrobe has been worn at least once. Nice!';
  }

  // marketplace search
  if (/\b(find|search|show|looking for|look for|any|recommend|suggest|buy|shop|marketplace|pre-?loved|second.?hand|listing|cheap|under|below)\b/.test(text) && /\b(listing|marketplace|pre-?loved|second.?hand|buy|shop|under|below|cheap|jacket|coat|shirt|tee|top|pants|trousers|jeans|skirt|dress|shoes|sneakers|loafers|boots|hoodie|cardigan|blazer)\b/.test(text) && !/\bwhat should i wear\b/.test(text)) {
    const slotWord = (['dress', 'outer', 'shoes', 'bottom', 'top'] as Slot[]).find((s) => ({ dress: /\bdress/, outer: /\b(jacket|coat|blazer|cardigan|hoodie)/, shoes: /\b(shoe|sneaker|loafer|boot|sandal)/, bottom: /\b(pant|trouser|jean|skirt|short|chino)/, top: /\b(shirt|tee|top|blouse|sweater|knit)/ })[s as 'dress'].test(text));
    const colour = colourKey(text) ? normColour(colourKey(text)!) : undefined;
    const budgetNow = /\b(?:under|below|less than|within|max)\s*(?:rm|\$)?\s*(\d{2,4})/.exec(text);
    const limit = budgetNow ? Number(budgetNow[1]) : prefs.budget;
    let pool = ctx.listings.filter((l) => (!slotWord || SLOT_RE[slotWord].test(`${l.category} ${l.name}`)) && (!colour || normColour(l.colour).includes(colour) || l.name.toLowerCase().includes(colour)) && (!limit || l.price <= limit));
    if (prefs.size) { const sized = pool.filter((l) => l.size.toLowerCase() === prefs.size); if (sized.length) pool = sized; }
    if (!ctx.listings.length) return 'There are no active pre-loved listings on the marketplace right now. Check back soon, or list something of your own.';
    if (!pool.length) return `I could not find an active listing${slotWord ? ` for ${slotName(slotWord).replace(/^a /, '')}` : ''}${colour ? ` in ${colour}` : ''}${limit ? ` under ${money(limit)}` : ''}. Try a wider budget or another colour.`;
    pool.sort((a, b) => a.price - b.price);
    return `I found ${pool.length} matching pre-loved listing${pool.length > 1 ? 's' : ''}${limit ? ` under ${money(limit)}` : ''}: ${pool.slice(0, 4).map((l) => `${l.name} (${normColour(l.colour)}, size ${l.size}, ${l.condition}) ${money(l.price)}`).join('; ')}. Open Marketplace Browsing to view or buy.`;
  }

  // orders
  if (/\b(order|delivery|parcel|shipping|shipped|track|purchase)\b/.test(text)) {
    if (!ctx.lastOrder) return 'You have not placed any orders yet. When you do, I can tell you its status here.';
    const o = ctx.lastOrder;
    return `Your latest order ${o.number} (placed ${o.date}, ${money(o.total)}) is ${o.status.toLowerCase()}. It contains: ${o.items.join(', ')}. Open Order History to see the details or use Message Seller to chat with the seller.`;
  }

  // a real-life situation: where, when and what you will be doing
  if (hasSituation) {
    const merged = parseSituation([...ctx.history.slice(-3), message]);
    const planned = merged.day ? ctx.plans.find((p) => (merged.day === 'tomorrow' && dayName(p.date, ctx.today) === 'tomorrow') || (merged.day === 'today' && p.date === ctx.today)) : undefined;
    return `${planned ? `Note: you already planned "${planned.outfitName}" for ${merged.day}. ` : ''}${planReply(ctx, prefs, merged, 0, false)}`;
  }

  // fabric care
  if (/\b(wool|merino|cashmere|cotton|linen|silk|satin|denim|jeans?|wash|washing|laundry|stain|iron|ironing|shrink|dry clean|fabric|care)\b/.test(text)) {
    if (/\b(wool|merino|knit|cashmere)\b/.test(text)) return 'Wash wool only when needed, in cold water with a wool detergent. Reshape it and dry it flat away from heat; fold it instead of hanging it so the shoulders do not stretch.';
    if (/\b(denim|jeans?)\b/.test(text)) return 'Wash denim inside out in cold water and not too often. Air-dry it to keep the colour and fit; spot-clean small marks.';
    if (/\b(silk|satin)\b/.test(text)) return 'Hand-wash silk in cool water with a gentle detergent, never wring it, and dry it flat in the shade. Iron on the lowest setting from the reverse side.';
    if (/\b(linen|cotton)\b/.test(text)) return 'Cotton and linen can be machine-washed in cool water. Take them out slightly damp and smooth them by hand so they need little ironing; line-dry to save energy.';
    return 'Always check the care label. As a rule: wash in cold water, use full loads, air-dry when possible and wash less often. It keeps clothes in good shape longer, which is the most sustainable choice.';
  }
  if (/\b(second.?hand|pre-?loved|resale|sell|donate|sustainab\w*|eco|recycle|thrift|circular|upcycl\w*)\b/.test(text))
    return `Buying pre-loved and selling what you no longer wear keeps clothes in use. Photograph items in natural light, describe the condition honestly and price them fairly.${wardrobe.some((p) => !p.wearCount) ? ` You have ${wardrobe.filter((p) => !p.wearCount).length} piece(s) you have never worn; those are good candidates to list or to style before buying anything new.` : ''}`;
  if (/\b(capsule|basics|essentials|minimal(ist)?|mix and match)\b/.test(text) || /build.*wardrobe/.test(text))
    return `A simple capsule wardrobe: 3 to 4 neutral tops, 2 to 3 bottoms, 1 to 2 layers, 1 dress or smart shirt and 2 pairs of versatile shoes in a palette of 3 colours.${wardrobe.length ? ` You currently have ${wardrobe.filter((p) => slotOf(p) === 'top').length} top(s), ${wardrobe.filter((p) => slotOf(p) === 'bottom').length} bottom(s), ${wardrobe.filter((p) => slotOf(p) === 'outer').length} layer(s) and ${wardrobe.filter((p) => slotOf(p) === 'shoes').length} pair(s) of shoes.` : ''}`;
  if (/\b(shoe|shoes|footwear|loafers?|sneakers?|boots?|sandals?|heels?)\b/.test(text)) {
    const shoes = wardrobe.filter((p) => slotOf(p) === 'shoes');
    return `Match shoes to the formality of the outfit: clean low-profile sneakers for casual, loafers or derbies for smart-casual and work, dressier pairs for formal events.${shoes.length ? ` Yours: ${shoes.slice(0, 3).map(label).join(', ')}.` : ' You have no shoes catalogued yet.'}`;
  }

  // colour matching
  const cm = /\b(?:go(?:es)? with|match(?:es)?|pair(?:s|ed)? with|wear with|combine|combination)\b.*?\b([a-z]+)\b/.exec(text);
  const askedColour = colourKey(text);
  if (askedColour && (/\b(go|goes|match|matches|pair|wear with|combine|colou?rs?)\b/.test(text) || cm)) {
    const c = normColour(askedColour);
    const mates = wardrobe.filter((p) => harmony(c, p.colour) >= 0.8 && normColour(colourKey(p.colour) || '') !== c);
    const pairs: Record<string, string> = { black: 'white, grey, beige, denim blue or a bold red/burgundy accent', white: 'almost everything: navy, black, olive, denim and earth tones', grey: 'navy, white, black, pastel pink or burgundy', navy: 'white, beige, grey, light blue or tan', beige: 'white, navy, brown, olive or soft pastels', brown: 'cream, beige, olive, denim blue or mustard', red: 'black, white, navy or denim', blue: 'white, grey, beige or tan', green: 'beige, white, brown or navy', olive: 'white, black, cream or tan', pink: 'grey, navy, white or olive', yellow: 'navy, grey, white or denim', purple: 'grey, black, white or cream', cream: 'brown, navy, olive or black', burgundy: 'grey, navy, cream or black' };
    return `${c[0].toUpperCase()}${c.slice(1)} works well with ${pairs[c] || 'neutrals such as white, grey, beige or navy'}.${mates.length ? ` From your wardrobe: ${mates.slice(0, 4).map(label).join(', ')}.` : wardrobe.length ? ' None of your catalogued pieces is an obvious partner yet.' : ''}`;
  }

  // weather
  if (/\b(rain|raining|monsoon|wet|cold|cool|freezing|air.?con)\b/.test(text))
    return `For rain or cool air-conditioned rooms, layer a light water-resistant jacket or cardigan over a breathable base, and wear quick-drying fabrics and shoes with grip.${outfitLine(ctx, prefs, 'Casual', 'Winter')}`;
  if (/\b(summer|malaysia|hot|humid|heat|warm|sunny|weather)\b/.test(text))
    return `For hot, humid weather choose breathable cotton or linen, a relaxed fit and light colours, with a thin layer for air-conditioned places.${outfitLine(ctx, prefs, 'Casual', 'Summer')}`;

  // occasion (also uses the previous message so "and for the evening?" keeps context)
  const asksOutfit = /\b(what|which|best|suggest|recommend|idea|ideas|style me|help)\b.*\b(wear|outfit|look|dress|clothes)\b|\b(outfit|wear)\b/.test(text);
  const occ = occasions.find((o) => o.test.test(text)) || (asksOutfit || /\b(and|what about|how about)\b/.test(text) ? occasions.find((o) => o.test.test(recent)) : undefined);
  if (occ) {
    const place = /\b([a-z]+)\s+(beach|island)\b/.exec(text);
    const vibe = /\b(minimal|classic|street|vintage|sporty|elegant|smart|boho|preppy|casual)\w*/.exec(recent)?.[0];
    const season = occ.occasion === 'Travel' ? 'Summer' : pickSeason(recent);
    return `For ${occ.title}${place ? ` at ${place[1][0].toUpperCase()}${place[1].slice(1)} ${place[2]}` : ''}${vibe ? ` in a ${vibe} style` : ''}: ${occ.advice} Colours that work well: ${occ.palette}${prefs.likedColours.length ? `; I will also lean on your liked colours (${prefs.likedColours.slice(0, 3).join(', ')})` : ''}.${outfitLine(ctx, prefs, occ.occasion, season)}`;
  }
  if (asksOutfit || /\b(wear|outfit|style|look|clothes|fashion|suggest|recommend|idea)\b/.test(text))
    return `Happy to help${first ? `, ${first}` : ''}! Tell me (1) the occasion, for example work, date, party, wedding, beach or a casual day out, and (2) the style you like. ${wardrobe.length ? `I will build it from your ${wardrobe.length} wardrobe piece(s) first.` : 'Your wardrobe is empty, so I will suggest pre-loved pieces from the marketplace.'}`;

  return `I can help with outfits for any occasion, what to wear on your planned days, colour matching, what your wardrobe is missing, pre-loved finds within your budget, fabric care and your latest order. Try: "what should I wear to a job interview?", "what am I missing?" or "find me a black jacket under 60".`;
}

/* ---------------------------------------------------------- outfit recommender */
export function localOutfitRecommendation(occasion: string, season: string, styleVibe: string, ctx: PersonalContext, variant = 0) {
  const prefs = parsePrefs(ctx.stylePrefs, ctx.history);
  const opts: Opts = { occasion, season, vibe: styleVibe, likedColours: prefs.likedColours, dislikedColours: prefs.dislikedColours, likedWords: prefs.likedWords };
  const combos = ctx.wardrobe.length ? composeOutfits(ctx.wardrobe, opts) : [];
  const pickable = combos.slice(0, Math.min(3, combos.length));
  const chosen = pickable.length ? pickable[((variant % pickable.length) + pickable.length) % pickable.length] : undefined;
  const check = chosen ? assess(chosen, opts) : { fit: 'poor' as const, warnings: [] as string[], weakSlots: [] as Slot[] };
  const missing = chosen ? [...chosen.missing, ...check.weakSlots].filter((x, i, a) => a.indexOf(x) === i) : (['top', 'bottom', 'shoes'] as Slot[]);
  const suggested = listingsFor(missing, chosen ? chosen.items : [], ctx.listings, prefs, 3, opts);
  const names = chosen ? chosen.items.map(label).join(', ') : '';
  const occ = occasion.toLowerCase(), seasonText = /all/i.test(season) ? 'any season' : season.toLowerCase();
  const gap = chosen && chosen.missing.length ? `Your wardrobe has no ${chosen.missing.map(slotName).join(' or ')} for this look.` : '';
  let advice: string;
  if (!chosen) advice = `${ctx.wardrobe.length ? 'None of your pieces form a complete outfit yet.' : 'Your wardrobe has no pieces yet.'} A ${occ} look needs a top, bottoms and shoes${COOL_SEASON.test(season) ? ' plus a layer' : ''}.${suggested.length ? ' These pre-loved listings go well together and fit your preferences:' : ' Add pieces in Wardrobe Management to get outfits built from your own clothes.'}`;
  else if (check.fit === 'good') advice = `For a ${occ} look in ${seasonText} conditions, wear ${names}. ${gap}${suggested.length ? ' The pre-loved pieces below would complete it.' : ''}`.trim();
  else advice = `Best available match from your wardrobe: ${names}. It is only a ${check.fit} match for a ${occ} occasion in ${seasonText} conditions, because your wardrobe does not have pieces that suit it well yet.${suggested.length ? ' The pre-loved pieces below would suit it better.' : ''}`;
  return {
    outfitName: `${styleVibe} ${occasion} Edit`,
    recommendedItemIds: chosen ? chosen.items.map((i) => i.id).filter(Boolean) as string[] : [],
    stylistAdvice: advice,
    reasons: chosen?.reasons ?? [],
    fit: chosen ? check.fit : 'none',
    warnings: check.warnings,
    alternatives: pickable.length,
    suggestedListings: suggested,
    nameHint: chosen && chosen.items.some((i) => isCodeName(i.name)) ? 'Some items have names like O1 or T2. Rename them (for example "Black drawstring shorts") in Wardrobe Management so the stylist can judge style and fabric better.' : '',
    sustainabilityTip: chosen && chosen.items.some((i) => !i.wearCount)
      ? 'Wearing pieces you have not worn yet gives them a purpose before you buy anything new.'
      : suggested.length ? 'Pre-loved listings keep clothes in use and usually cost far less than new.' : 'Restyling pieces you already own cuts unnecessary purchases.',
  };
}
