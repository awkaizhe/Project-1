import type { Express, Request, RequestHandler, Response } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { execute, getPool, rows } from './database/mysql';
import { notify } from './social-extras';

/**
 * Requirements that were missing or only partly done (FYP Chapter 3 functional requirements):
 *  FR-07 password reset, FR-16 edit outfits, FR-32/33 seller sales records and order status,
 *  FR-44 comment sentiment, FR-53/54 content moderation (flag, review, remove) and role/table consistency.
 * Tables/columns are created automatically on start-up, so no manual migration is needed.
 */
const uid = () => crypto.randomUUID();
const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

export const passwordRule = z.string().min(8, 'Password must be at least 8 characters.').max(128)
  .regex(/[a-z]/, 'Password must include a lowercase letter.').regex(/[A-Z]/, 'Password must include an uppercase letter.').regex(/\d/, 'Password must include a number.');
export const phoneRule = z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,19}$/, 'Enter a valid phone number, for example +60 12-345 6789.');

/* ------------------------------------------------------------- FR-44 sentiment */
const POSITIVE = /\b(love|loved|loving|great|beautiful|nice|amazing|good|stunning|gorgeous|cute|perfect|awesome|lovely|cool|fantastic|elegant|stylish|pretty|wonderful|best|fire|slay|chic)\b/g;
const NEGATIVE = /\b(hate|hated|bad|ugly|awful|terrible|horrible|worst|disgusting|trash|stupid|boring|tacky|fake|scam|cringe|gross|dumb|loser|idiot)\b/g;
const NEGATED = /\b(?:not|no|never|isn'?t|wasn'?t|don'?t|doesn'?t|didn'?t)\s+(?:\w+\s+)?(?:good|nice|great|beautiful|pretty|cute|amazing|stylish|lovely|cool|perfect)\b/g;
export function analyseSentiment(text: string): 'positive' | 'neutral' | 'negative' {
  const t = text.toLowerCase();
  const negated = (t.match(NEGATED) || []).length;
  const score = (t.match(POSITIVE) || []).length - negated - (t.match(NEGATIVE) || []).length - negated;
  return score > 0 ? 'positive' : score < 0 ? 'negative' : 'neutral';
}

/* ------------------------------------------------- role subtype tables (customers / sellers / administrators) */
export async function syncRoleTables(userId: string, role: 'customer' | 'seller' | 'admin') {
  const table = role === 'admin' ? 'administrators' : `${role}s`;
  await execute(`INSERT IGNORE INTO ${table} (user_id) VALUES (?)`, [userId]);
  // An administrator is not a customer or seller any more; a seller keeps the customer row because sellers can still shop.
  if (role === 'admin') { await execute('DELETE FROM customers WHERE user_id=?', [userId]); await execute('DELETE FROM sellers WHERE user_id=?', [userId]); }
  else { await execute('DELETE FROM administrators WHERE user_id=?', [userId]); if (role === 'customer') await execute('DELETE FROM sellers WHERE user_id=?', [userId]); }
}

export async function ensureRequirementSchema() {
  await execute(`CREATE TABLE IF NOT EXISTS password_resets (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_password_resets_token (token_hash),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`);
  // Per-seller fulfilment: one order can contain items from several sellers, so each seller ships their own items.
  const col = await rows<any>("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='order_items' AND COLUMN_NAME='fulfilment_status'");
  if (!col.length) {
    await execute("ALTER TABLE order_items ADD COLUMN fulfilment_status ENUM('processing','shipped','delivered') NOT NULL DEFAULT 'processing'");
    await execute("UPDATE order_items oi JOIN orders o ON o.id=oi.order_id SET oi.fulfilment_status=o.status WHERE o.status IN ('shipped','delivered')");
  }
  // Make sure every user has the row for their role (older data and role changes made before this version).
  await execute("INSERT IGNORE INTO customers (user_id) SELECT id FROM users WHERE role IN ('customer','seller')");
  await execute("INSERT IGNORE INTO sellers (user_id) SELECT id FROM users WHERE role='seller'");
  await execute("INSERT IGNORE INTO administrators (user_id) SELECT id FROM users WHERE role='admin'");
}

type Mw = (...allowed: ('customer' | 'seller' | 'admin')[]) => RequestHandler;

async function removeContent(type: 'post' | 'comment', id: string, actorId: string, reason: string) {
  const author = type === 'post'
    ? (await rows<any>('SELECT author_id AS uid FROM posts WHERE id=?', [id]))[0]
    : (await rows<any>('SELECT user_id AS uid FROM comments WHERE id=?', [id]))[0];
  if (!author) return false;
  if (type === 'post') {
    await execute("UPDATE moderation_cases SET status='removed',reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP WHERE status='pending' AND target_type='comment' AND target_id IN (SELECT id FROM comments WHERE post_id=?)", [actorId, id]);
    await execute('DELETE FROM posts WHERE id=?', [id]); // comments and likes are removed by the foreign keys
  } else await execute('DELETE FROM comments WHERE id=?', [id]);
  await execute("UPDATE moderation_cases SET status='removed',reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP WHERE status='pending' AND target_type=? AND target_id=?", [actorId, type, id]);
  if (author.uid !== actorId) await notify(author.uid, actorId, 'moderation', id, `Your ${type} was removed by a moderator: ${reason}`.slice(0, 290));
  return true;
}

/* Real API latency: a rolling average of the last 200 /api requests. */
const samples: number[] = [];
const startedAt = Date.now();
export function latencyMiddleware(q: Request, r: Response, next: () => void) {
  if (!q.path.startsWith('/api')) return next();
  const t0 = process.hrtime.bigint();
  r.on('finish', () => { samples.push(Number(process.hrtime.bigint() - t0) / 1e6); if (samples.length > 200) samples.shift(); });
  next();
}

/* Real e-mail through any SMTP server (Gmail app password works). Returns false if SMTP is not configured. */
export const mailConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
async function sendMail(to: string, subject: string, text: string, html: string) {
  if (!mailConfigured()) return false;
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  await transport.sendMail({ from: process.env.MAIL_FROM || `PerStyle AI <${process.env.SMTP_USER}>`, to, subject, text, html });
  return true;
}

export function registerRequirementRoutes(app: Express, auth: RequestHandler, role: Mw, limiter: RequestHandler, strictLimiter: RequestHandler) {
  /* ------------------------------------------------ FR-55 real system health */
  app.get('/api/admin/system-health', auth, role('admin'), async (_q: Request, r: Response) => {
    const t0 = Date.now(); let dbOk = true;
    try { await rows('SELECT 1'); } catch { dbOk = false; }
    const dbMs = Date.now() - t0;
    const one = async (sql: string) => Number(((await rows<any>(sql))[0] || {}).n || 0);
    const avg = samples.length ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length) : 0;
    const counts = {
      users: await one('SELECT COUNT(*) n FROM users'), activeUsers: await one("SELECT COUNT(*) n FROM users WHERE status='active'"),
      garments: await one('SELECT COUNT(*) n FROM clothing_items'), outfits: await one('SELECT COUNT(*) n FROM outfits'),
      listings: await one("SELECT COUNT(*) n FROM products WHERE status='active'"), orders: await one('SELECT COUNT(*) n FROM orders'),
      posts: await one('SELECT COUNT(*) n FROM posts'), openReports: await one("SELECT COUNT(*) n FROM moderation_cases WHERE status='pending'"),
    };
    const events = await rows<any>(`
      (SELECT created_at ts,'Auth' service,CONCAT('New account registered: ',name) message FROM users)
      UNION ALL (SELECT created_at,'Marketplace',CONCAT('Order placed, total ',total_amount) FROM orders)
      UNION ALL (SELECT created_at,'Wardrobe',CONCAT('Garment added: ',name) FROM clothing_items)
      UNION ALL (SELECT created_at,'Outfits',CONCAT('Outfit saved: ',name) FROM outfits)
      UNION ALL (SELECT created_at,'Community','New community post' FROM posts)
      UNION ALL (SELECT created_at,'Moderation',CONCAT('Report filed on a ',target_type) FROM moderation_cases)
      ORDER BY ts DESC LIMIT 12`).catch(() => [] as any[]);
    const aiUrl = process.env.AI_SERVICE_URL; let aiState = 'Local engine (no AI_SERVICE_URL set)'; let aiOk = true;
    if (aiUrl) { try { const c = new AbortController(); setTimeout(() => c.abort(), 1500); await fetch(aiUrl, { signal: c.signal }); aiState = 'EfficientNet + FAISS service reachable'; } catch { aiState = 'EfficientNet + FAISS unreachable, using local fallback'; aiOk = false; } }
    const mem = process.memoryUsage();
    r.json({
      status: dbOk ? 'Healthy' : 'Degraded', uptimeSeconds: Math.round((Date.now() - startedAt) / 1000), apiAvgLatencyMs: avg, apiSamples: samples.length, dbLatencyMs: dbMs, dbOk,
      memoryMb: Math.round(mem.rss / 1048576), nodeVersion: process.version, counts,
      stylist: process.env.GEMINI_API_KEY ? `Gemini (${process.env.GEMINI_MODEL || 'gemini-3.6-flash'}) with local fallback` : 'Local rule-based stylist (no Gemini key set)',
      vision: { text: aiState, ok: aiOk },
      events: events.map((e: any) => ({ time: String(e.ts), service: e.service, message: e.message })),
    });
  });

  /* ---------------------------------------- real change password + deactivate account */
  app.post('/api/profile/change-password', auth, strictLimiter, async (q: Request, r: Response) => {
    const p = z.object({ currentPassword: z.string().min(1).max(128), newPassword: passwordRule }).safeParse(q.body);
    if (!p.success) return r.status(400).json({ message: p.error.issues[0]?.message || 'Invalid password details.' });
    const user = (await rows<any>('SELECT password_hash FROM users WHERE id=?', [q.auth!.id]))[0];
    if (!user || !(await bcrypt.compare(p.data.currentPassword, user.password_hash))) return r.status(400).json({ message: 'Your current password is not correct.' });
    if (p.data.currentPassword === p.data.newPassword) return r.status(400).json({ message: 'Choose a new password that is different from the current one.' });
    await execute('UPDATE users SET password_hash=? WHERE id=?', [await bcrypt.hash(p.data.newPassword, 12), q.auth!.id]);
    r.json({ message: 'Password changed.' });
  });

  app.post('/api/profile/deactivate', auth, strictLimiter, async (q: Request, r: Response) => {
    const p = z.object({ password: z.string().min(1).max(128) }).safeParse(q.body);
    if (!p.success) return r.status(400).json({ message: 'Enter your password to confirm.' });
    if (q.auth!.role === 'admin') return r.status(400).json({ message: 'Administrator accounts cannot be deactivated here.' });
    const user = (await rows<any>('SELECT password_hash FROM users WHERE id=?', [q.auth!.id]))[0];
    if (!user || !(await bcrypt.compare(p.data.password, user.password_hash))) return r.status(400).json({ message: 'Your password is not correct.' });
    await execute("UPDATE users SET status='suspended' WHERE id=?", [q.auth!.id]);
    await execute("UPDATE products SET status='removed' WHERE seller_id=? AND status='active'", [q.auth!.id]);
    r.clearCookie('perstyle_token', { path: '/' });
    r.json({ message: 'Your account has been deactivated. Your listings were removed from the marketplace. An administrator can reactivate it.' });
  });

  /* ------------------------------------------------------- FR-07 password reset */
  app.post('/api/auth/forgot-password', strictLimiter, async (q: Request, r: Response) => {
    const p = z.object({ email: z.string().email() }).safeParse(q.body);
    if (!p.success) return r.status(400).json({ message: 'Enter a valid email address.' });
    const user = (await rows<any>('SELECT id,email,status FROM users WHERE email=?', [p.data.email.toLowerCase()]))[0];
    const out: { message: string; resetLink?: string } = { message: 'If an account with that email exists, a password reset link has been created. It is valid for 15 minutes.' };
    if (user && user.status !== 'suspended') {
      const token = crypto.randomBytes(32).toString('hex');
      await execute('UPDATE password_resets SET used_at=CURRENT_TIMESTAMP WHERE user_id=? AND used_at IS NULL', [user.id]);
      await execute('INSERT INTO password_resets (id,user_id,token_hash,expires_at) VALUES (?,?,?,DATE_ADD(NOW(), INTERVAL 15 MINUTE))', [uid(), user.id, sha256(token)]);
      const configured = process.env.APP_URL || '';
      const base = /^https?:\/\//i.test(configured) ? configured.replace(/\/+$/, '') : `${q.protocol}://${q.get('host')}`; // ignores placeholder values such as MY_APP_URL
      const link = `${base}/?reset=${token}`;
      // No e-mail server is configured for this project, so the link is printed in the server console.
      console.log(`[password reset] ${user.email}: ${link}`);
      // Demo mode: also show the link on screen so the feature can be tested without e-mail. Turn this off in real use.
      let emailed = false;
      try {
        emailed = await sendMail(user.email, 'Reset your PerStyle AI password',
          `Hello,\n\nUse this link to choose a new password. It works once and expires in 15 minutes:\n${link}\n\nIf you did not ask for this, ignore this e-mail.`,
          `<p>Hello,</p><p>Use this link to choose a new password. It works once and expires in 15 minutes:</p><p><a href="${link}">Reset my password</a></p><p style="color:#777">If you did not ask for this, ignore this e-mail.</p>`);
      } catch (error) { console.warn('[password reset] e-mail could not be sent:', (error as Error).message); }
      if (emailed) out.message = 'A password reset link has been sent to that e-mail address. It is valid for 15 minutes. Check your spam folder too.';
      if (process.env.DEMO_SHOW_RESET_LINK === 'true' || (!emailed && !mailConfigured() && process.env.NODE_ENV !== 'production' && process.env.DEMO_SHOW_RESET_LINK !== 'false')) out.resetLink = link;
    }
    r.json(out);
  });

  app.post('/api/auth/reset-password', strictLimiter, async (q: Request, r: Response) => {
    const p = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), password: passwordRule }).safeParse(q.body);
    if (!p.success) return r.status(400).json({ message: p.error.issues[0]?.message || 'Invalid request.' });
    const reset = (await rows<any>('SELECT id,user_id FROM password_resets WHERE token_hash=? AND used_at IS NULL AND expires_at>NOW()', [sha256(p.data.token)]))[0];
    if (!reset) return r.status(400).json({ message: 'This reset link is invalid or has expired. Please request a new one.' });
    await execute('UPDATE users SET password_hash=? WHERE id=?', [await bcrypt.hash(p.data.password, 12), reset.user_id]);
    await execute('UPDATE password_resets SET used_at=CURRENT_TIMESTAMP WHERE user_id=? AND used_at IS NULL', [reset.user_id]);
    r.json({ message: 'Your password has been changed. You can now log in.' });
  });

  /* ------------------------------------------------------------ FR-16 edit outfits */
  app.patch('/api/outfits/:id', auth, async (q: Request, r: Response) => {
    const p = z.object({ name: z.string().trim().min(1).max(100).optional(), occasion: z.string().max(30).optional(), season: z.string().max(30).optional(), itemIds: z.array(z.string().uuid()).min(1).max(10).optional(), tags: z.array(z.string().max(40)).max(10).optional(), previewImage: z.string().max(500).optional() }).safeParse(q.body);
    if (!p.success) return r.status(400).json({ message: 'Invalid outfit details.' });
    const outfit = (await rows<any>('SELECT id FROM outfits WHERE id=? AND user_id=?', [q.params.id, q.auth!.id]))[0];
    if (!outfit) return r.status(404).json({ message: 'Outfit not found.' });
    if (p.data.itemIds) {
      const unique = [...new Set(p.data.itemIds)];
      const own = await rows<any>(`SELECT ci.id FROM clothing_items ci JOIN wardrobe w ON w.id=ci.wardrobe_id WHERE w.user_id=? AND ci.id IN (${unique.map(() => '?').join(',')})`, [q.auth!.id, ...unique]);
      if (own.length !== unique.length) return r.status(400).json({ message: 'Some selected items are not in your wardrobe.' });
      p.data.itemIds = unique;
    }
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();
      const map: Record<string, unknown> = { name: p.data.name, occasion: p.data.occasion, season: p.data.season, preview_image: p.data.previewImage, tags: p.data.tags ? JSON.stringify(p.data.tags) : undefined };
      const entries = Object.entries(map).filter(([, v]) => v !== undefined);
      if (entries.length) await conn.execute(`UPDATE outfits SET ${entries.map(([k]) => `${k}=?`).join(',')} WHERE id=?`, [...entries.map(([, v]) => v as string), outfit.id]);
      if (p.data.itemIds) {
        await conn.execute('DELETE FROM outfit_items WHERE outfit_id=?', [outfit.id]);
        for (const itemId of p.data.itemIds) await conn.execute('INSERT INTO outfit_items (outfit_id,clothing_item_id) VALUES (?,?)', [outfit.id, itemId]);
      }
      await conn.commit();
      r.json({ id: outfit.id, ...p.data });
    } catch (error) { await conn.rollback(); console.error(error); r.status(500).json({ message: 'Could not update this outfit.' }); } finally { conn.release(); }
  });

  /* ------------------------------------------- FR-32 / FR-33 sales records and order status */
  app.get('/api/seller/sales', auth, role('seller', 'admin'), async (q: Request, r: Response) => {
    const items = await rows<any>(`SELECT oi.id,oi.order_id AS orderId,oi.item_name AS name,oi.price,oi.quantity,oi.image_url AS imageUrl,oi.size,oi.fulfilment_status AS status,
      o.order_number AS orderNumber,o.status AS orderStatus,o.payment_method AS paymentMethod,o.delivery_address AS deliveryAddress,DATE(o.created_at) AS date,u.name AS buyerName
      FROM order_items oi JOIN orders o ON o.id=oi.order_id JOIN users u ON u.id=o.buyer_id WHERE oi.seller_id=? ORDER BY o.created_at DESC`, [q.auth!.id]);
    const parsed = items.map((x: any) => { let address: unknown = {}; try { address = typeof x.deliveryAddress === 'string' ? JSON.parse(x.deliveryAddress) : x.deliveryAddress || {}; } catch { /* leave empty */ } return { ...x, price: Number(x.price), date: String(x.date).slice(0, 10), deliveryAddress: address }; });
    const revenue = parsed.reduce((sum: number, x: any) => sum + x.price * x.quantity, 0);
    r.json({ items: parsed, summary: { itemsSold: parsed.length, revenue, processing: parsed.filter((x: any) => x.status === 'processing').length, shipped: parsed.filter((x: any) => x.status === 'shipped').length, delivered: parsed.filter((x: any) => x.status === 'delivered').length } });
  });

  app.patch('/api/seller/order-items/:id/status', auth, role('seller', 'admin'), async (q: Request, r: Response) => {
    const p = z.object({ status: z.enum(['shipped', 'delivered']) }).safeParse(q.body);
    if (!p.success) return r.status(400).json({ message: 'Choose Shipped or Delivered.' });
    const item = (await rows<any>('SELECT oi.id,oi.order_id,oi.item_name,oi.fulfilment_status AS status,o.order_number,o.buyer_id,o.status AS orderStatus FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.id=? AND oi.seller_id=?', [q.params.id, q.auth!.id]))[0];
    if (!item) return r.status(404).json({ message: 'Order item not found.' });
    if (item.orderStatus === 'cancelled') return r.status(409).json({ message: 'This order was cancelled.' });
    const flow = ['processing', 'shipped', 'delivered'];
    if (flow.indexOf(p.data.status) !== flow.indexOf(item.status) + 1) return r.status(409).json({ message: item.status === 'delivered' ? 'This item is already delivered.' : `An item must be marked ${flow[flow.indexOf(item.status) + 1]} next.` });
    await execute('UPDATE order_items SET fulfilment_status=? WHERE id=?', [p.data.status, item.id]);
    const all = (await rows<any>('SELECT fulfilment_status AS s FROM order_items WHERE order_id=?', [item.order_id])).map((x: any) => x.s);
    const overall = all.every((s: string) => s === 'delivered') ? 'delivered' : all.every((s: string) => s !== 'processing') ? 'shipped' : 'processing';
    await execute('UPDATE orders SET status=? WHERE id=?', [overall, item.order_id]);
    await notify(item.buyer_id, q.auth!.id, 'order', `${item.order_id}:${q.auth!.id}`, `marked "${item.item_name}" in order ${item.order_number} as ${p.data.status}`);
    r.json({ status: p.data.status, orderStatus: overall });
  });

  /* ----------------------------------- FR-53 / FR-54 content moderation (flag, review, remove) */
  app.post('/api/moderation/report', auth, limiter, async (q: Request, r: Response) => {
    const p = z.object({ targetType: z.enum(['post', 'comment']), targetId: z.string().uuid(), reason: z.string().trim().min(3, 'Please give a short reason.').max(300) }).safeParse(q.body);
    if (!p.success) return r.status(400).json({ message: p.error.issues[0]?.message || 'Invalid report.' });
    const owner = p.data.targetType === 'post'
      ? (await rows<any>('SELECT author_id AS uid FROM posts WHERE id=?', [p.data.targetId]))[0]
      : (await rows<any>('SELECT user_id AS uid FROM comments WHERE id=?', [p.data.targetId]))[0];
    if (!owner) return r.status(404).json({ message: 'This content no longer exists.' });
    if (owner.uid === q.auth!.id) return r.status(400).json({ message: 'You cannot report your own content.' });
    if ((await rows('SELECT id FROM moderation_cases WHERE reporter_id=? AND target_type=? AND target_id=? AND status=\'pending\'', [q.auth!.id, p.data.targetType, p.data.targetId]))[0]) return r.status(409).json({ message: 'You already reported this. A moderator will review it.' });
    await execute('INSERT INTO moderation_cases (id,reporter_id,target_type,target_id,reason) VALUES (?,?,?,?,?)', [uid(), q.auth!.id, p.data.targetType, p.data.targetId, p.data.reason]);
    r.status(201).json({ message: 'Thank you. A moderator will review this content.' });
  });

  app.get('/api/admin/moderation/queue', auth, role('admin'), async (_q: Request, r: Response) => {
    const cases = await rows<any>(`SELECT m.id,m.target_type AS targetType,m.target_id AS targetId,m.reason,m.status,m.created_at AS createdAt,COALESCE(u.name,'Deleted user') AS reporterName
      FROM moderation_cases m LEFT JOIN users u ON u.id=m.reporter_id WHERE m.target_type IN ('post','comment') ORDER BY (m.status='pending') DESC,m.created_at DESC LIMIT 200`);
    const ids = (type: string) => cases.filter((c: any) => c.targetType === type).map((c: any) => c.targetId);
    const postIds = ids('post'), commentIds = ids('comment');
    const posts = postIds.length ? await rows<any>(`SELECT p.id,p.caption AS text,p.image_url AS imageUrl,u.name AS authorName FROM posts p JOIN users u ON u.id=p.author_id WHERE p.id IN (${postIds.map(() => '?').join(',')})`, postIds) : [];
    const comments = commentIds.length ? await rows<any>(`SELECT c.id,c.body AS text,c.sentiment,u.name AS authorName FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id IN (${commentIds.map(() => '?').join(',')})`, commentIds) : [];
    const detail = (c: any) => (c.targetType === 'post' ? posts : comments).find((x: any) => x.id === c.targetId);
    const flagged = cases.map((c: any) => ({ ...c, content: detail(c) || null }));
    // Comments the sentiment analysis marked negative, even if nobody reported them yet.
    const negative = await rows<any>(`SELECT c.id,c.post_id AS postId,c.body AS text,c.sentiment,u.name AS authorName,c.created_at AS createdAt FROM comments c JOIN users u ON u.id=c.user_id
      WHERE c.sentiment='negative' AND c.id NOT IN (SELECT target_id FROM moderation_cases WHERE target_type='comment' AND status='pending') ORDER BY c.created_at DESC LIMIT 30`);
    r.json({ flagged, negativeComments: negative });
  });

  app.patch('/api/admin/moderation/:id', auth, role('admin'), async (q: Request, r: Response) => {
    const p = z.object({ action: z.enum(['approve', 'remove']) }).safeParse(q.body);
    if (!p.success) return r.status(400).json({ message: 'Invalid moderation action.' });
    const c = (await rows<any>('SELECT id,target_type,target_id,reason,status FROM moderation_cases WHERE id=?', [q.params.id]))[0];
    if (!c) return r.status(404).json({ message: 'Case not found.' });
    if (p.data.action === 'remove' && (c.target_type === 'post' || c.target_type === 'comment')) {
      const removed = await removeContent(c.target_type, c.target_id, q.auth!.id, c.reason);
      if (!removed) await execute("UPDATE moderation_cases SET status='removed',reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=?", [q.auth!.id, c.id]);
      return r.json({ status: 'removed' });
    }
    await execute("UPDATE moderation_cases SET status='reviewed',reviewed_by=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=?", [q.auth!.id, c.id]);
    r.json({ status: 'reviewed' });
  });

  // Owners can delete their own posts/comments; administrators can delete any (saved in the database, not only on screen).
  app.delete('/api/posts/:id', auth, async (q: Request, r: Response) => {
    const post = (await rows<any>('SELECT author_id FROM posts WHERE id=?', [q.params.id]))[0];
    if (!post) return r.status(404).json({ message: 'Post not found.' });
    if (post.author_id !== q.auth!.id && q.auth!.role !== 'admin') return r.status(403).json({ message: 'You can only delete your own posts.' });
    await removeContent('post', String(q.params.id), q.auth!.id, 'it broke the community guidelines');
    r.json({ deleted: true });
  });
  app.delete('/api/posts/:postId/comments/:id', auth, async (q: Request, r: Response) => {
    const comment = (await rows<any>('SELECT user_id FROM comments WHERE id=? AND post_id=?', [q.params.id, q.params.postId]))[0];
    if (!comment) return r.status(404).json({ message: 'Comment not found.' });
    if (comment.user_id !== q.auth!.id && q.auth!.role !== 'admin') return r.status(403).json({ message: 'You can only delete your own comments.' });
    await removeContent('comment', String(q.params.id), q.auth!.id, 'it broke the community guidelines');
    r.json({ deleted: true });
  });
}
