import type { Express, NextFunction, Request, RequestHandler, Response } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { execute, rows } from './database/mysql';

/**
 * Notifications, saved delivery addresses and buyer/seller order chat.
 * The tables are created automatically on start-up (CREATE TABLE IF NOT EXISTS), so no manual migration is needed.
 */
const uid = () => crypto.randomUUID();

export async function ensureExtraSchema() {
  await execute(`CREATE TABLE IF NOT EXISTS notifications (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    actor_id CHAR(36) NULL,
    type VARCHAR(20) NOT NULL,
    ref_id VARCHAR(80) NULL,
    text VARCHAR(300) NOT NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notifications_user (user_id, is_read, created_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
  )`);
  await execute(`CREATE TABLE IF NOT EXISTS user_addresses (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    label VARCHAR(30) NOT NULL,
    full_name VARCHAR(80) NOT NULL,
    phone VARCHAR(25) NOT NULL,
    address_line VARCHAR(200) NOT NULL,
    city VARCHAR(80) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    country VARCHAR(60) NOT NULL,
    is_default TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_addresses_user (user_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`);
  await execute(`CREATE TABLE IF NOT EXISTS order_messages (
    id CHAR(36) PRIMARY KEY,
    order_id CHAR(36) NOT NULL,
    seller_id CHAR(36) NOT NULL,
    sender_id CHAR(36) NOT NULL,
    body VARCHAR(1000) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_order_messages_thread (order_id, seller_id, created_at),
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
  )`);
}

/** Creates a notification for `userId` caused by `actorId` (never notifies someone about their own action). */
export async function notify(userId: string, actorId: string | null, type: 'like' | 'comment' | 'follow' | 'message' | 'order' | 'moderation', refId: string | null, text: string) {
  if (!userId || userId === actorId) return;
  try {
    // A repeated like/follow replaces the older notification instead of piling up.
    if (type === 'like' || type === 'follow') await execute('DELETE FROM notifications WHERE user_id=? AND actor_id<=>? AND type=? AND ref_id<=>?', [userId, actorId, type, refId]);
    await execute('INSERT INTO notifications (id,user_id,actor_id,type,ref_id,text) VALUES (?,?,?,?,?,?)', [uid(), userId, actorId, type, refId, text.slice(0, 300)]);
  } catch (error) { console.warn('Could not create notification:', (error as Error).message); }
}

const addressSchema = z.object({
  label: z.string().trim().min(1).max(30),
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(25).optional(), // optional: checkout uses the phone number from the profile
  address: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(3).max(20),
  country: z.string().trim().min(2).max(60),
  isDefault: z.boolean().optional(),
});
const mapAddress = (a: any) => ({ id: a.id, label: a.label, fullName: a.full_name, phone: a.phone, address: a.address_line, city: a.city, postalCode: a.postal_code, country: a.country, isDefault: Boolean(a.is_default) });

export function registerExtraRoutes(app: Express, auth: RequestHandler, messageLimiter: RequestHandler) {
  // ---------- Notifications ----------
  app.get('/api/notifications', auth, async (q: Request, r: Response) => {
    const items = await rows<any>(`SELECT n.id,n.type,n.ref_id AS refId,n.text,n.is_read AS isRead,UNIX_TIMESTAMP(n.created_at) AS createdTs,COALESCE(u.name,'Someone') AS actorName,COALESCE(u.avatar_url,'') AS actorAvatar FROM notifications n LEFT JOIN users u ON u.id=n.actor_id WHERE n.user_id=? ORDER BY n.created_at DESC LIMIT 40`, [q.auth!.id]);
    const counts = (await rows<any>(`SELECT COUNT(*) AS total,COALESCE(SUM(type='message'),0) AS messages FROM notifications WHERE user_id=? AND is_read=0`, [q.auth!.id]))[0];
    r.json({ items: items.map((n) => ({ ...n, isRead: Boolean(n.isRead), createdTs: Number(n.createdTs) })), unread: Number(counts.total), unreadMessages: Number(counts.messages) });
  });
  app.post('/api/notifications/read', auth, async (q: Request, r: Response) => {
    const p = z.object({ id: z.string().max(40).optional() }).safeParse(q.body ?? {});
    if (!p.success) return r.status(400).json({ message: 'Invalid request.' });
    if (p.data.id) await execute('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?', [p.data.id, q.auth!.id]);
    else await execute('UPDATE notifications SET is_read=1 WHERE user_id=?', [q.auth!.id]);
    r.json({ ok: true });
  });

  // ---------- Change the delivery address of an order that has not shipped yet ----------
  // Orders keep their own copy (snapshot) of the address, so deleting or editing a saved address never changes an order.
  app.patch('/api/orders/:id/address', auth, async (q: Request, r: Response) => {
    const p = addressSchema.omit({ label: true }).safeParse(q.body); if (!p.success) return r.status(400).json({ message: 'Please complete every address field correctly.' });
    const order = (await rows<any>('SELECT id,order_number,status,delivery_address FROM orders WHERE id=? AND buyer_id=?', [q.params.id, q.auth!.id]))[0];
    if (!order) return r.status(404).json({ message: 'Order not found.' });
    if (String(order.status).toLowerCase() !== 'processing') return r.status(409).json({ message: 'This order has already been shipped, so its address can no longer be changed.' });
    let previous: any = {}; try { previous = typeof order.delivery_address === 'string' ? JSON.parse(order.delivery_address) : order.delivery_address || {}; } catch { /* keep empty */ }
    const next = { ...previous, fullName: p.data.fullName, phone: p.data.phone || previous.phone || '', address: p.data.address, city: p.data.city, postalCode: p.data.postalCode, country: p.data.country };
    await execute('UPDATE orders SET delivery_address=? WHERE id=?', [JSON.stringify(next), order.id]);
    for (const row of await rows<any>('SELECT DISTINCT seller_id FROM order_items WHERE order_id=?', [order.id]))
      await notify(row.seller_id, q.auth!.id, 'order', `${order.id}:${row.seller_id}`, `changed the delivery address for order ${order.order_number}`);
    r.json({ deliveryAddress: next });
  });

  // ---------- Saved addresses ----------
  app.get('/api/addresses', auth, async (q: Request, r: Response) => {
    r.json((await rows<any>('SELECT * FROM user_addresses WHERE user_id=? ORDER BY is_default DESC,created_at ASC', [q.auth!.id])).map(mapAddress));
  });
  app.post('/api/addresses', auth, async (q: Request, r: Response) => {
    const p = addressSchema.safeParse(q.body); if (!p.success) return r.status(400).json({ message: 'Please complete every address field correctly.' });
    const count = Number((await rows<any>('SELECT COUNT(*) AS total FROM user_addresses WHERE user_id=?', [q.auth!.id]))[0].total);
    if (count >= 10) return r.status(400).json({ message: 'You can save up to 10 addresses.' });
    const id = uid(), makeDefault = count === 0 || Boolean(p.data.isDefault);
    const profilePhone = String((await rows<any>('SELECT phone FROM users WHERE id=?', [q.auth!.id]))[0]?.phone || '');
    if (makeDefault) await execute('UPDATE user_addresses SET is_default=0 WHERE user_id=?', [q.auth!.id]);
    await execute('INSERT INTO user_addresses (id,user_id,label,full_name,phone,address_line,city,postal_code,country,is_default) VALUES (?,?,?,?,?,?,?,?,?,?)', [id, q.auth!.id, p.data.label, p.data.fullName, p.data.phone || profilePhone, p.data.address, p.data.city, p.data.postalCode, p.data.country, makeDefault ? 1 : 0]);
    r.status(201).json(mapAddress((await rows<any>('SELECT * FROM user_addresses WHERE id=?', [id]))[0]));
  });
  app.patch('/api/addresses/:id', auth, async (q: Request, r: Response) => {
    const p = addressSchema.safeParse(q.body); if (!p.success) return r.status(400).json({ message: 'Please complete every address field correctly.' });
    const existing = (await rows<any>('SELECT id FROM user_addresses WHERE id=? AND user_id=?', [q.params.id, q.auth!.id]))[0];
    if (!existing) return r.status(404).json({ message: 'Address not found.' });
    if (p.data.isDefault) await execute('UPDATE user_addresses SET is_default=0 WHERE user_id=?', [q.auth!.id]);
    await execute(`UPDATE user_addresses SET label=?,full_name=?,phone=COALESCE(?,phone),address_line=?,city=?,postal_code=?,country=?${p.data.isDefault ? ',is_default=1' : ''} WHERE id=? AND user_id=?`, [p.data.label, p.data.fullName, p.data.phone ?? null, p.data.address, p.data.city, p.data.postalCode, p.data.country, q.params.id, q.auth!.id]);
    r.json(mapAddress((await rows<any>('SELECT * FROM user_addresses WHERE id=?', [q.params.id]))[0]));
  });
  app.post('/api/addresses/:id/default', auth, async (q: Request, r: Response) => {
    const existing = (await rows<any>('SELECT id FROM user_addresses WHERE id=? AND user_id=?', [q.params.id, q.auth!.id]))[0];
    if (!existing) return r.status(404).json({ message: 'Address not found.' });
    await execute('UPDATE user_addresses SET is_default=(id=?) WHERE user_id=?', [q.params.id, q.auth!.id]);
    r.json({ ok: true });
  });
  app.delete('/api/addresses/:id', auth, async (q: Request, r: Response) => {
    const existing = (await rows<any>('SELECT id,is_default FROM user_addresses WHERE id=? AND user_id=?', [q.params.id, q.auth!.id]))[0];
    if (!existing) return r.status(404).json({ message: 'Address not found.' });
    await execute('DELETE FROM user_addresses WHERE id=? AND user_id=?', [q.params.id, q.auth!.id]);
    if (existing.is_default) await execute('UPDATE user_addresses SET is_default=1 WHERE user_id=? ORDER BY created_at DESC LIMIT 1', [q.auth!.id]);
    r.json({ ok: true });
  });

  // ---------- Buyer / seller chat about an order (one thread per order and seller) ----------
  const participant = async (orderId: string, sellerId: string, userId: string) => {
    const order = (await rows<any>('SELECT o.id,o.order_number AS orderNumber,o.buyer_id AS buyerId FROM orders o WHERE o.id=? AND EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id=o.id AND oi.seller_id=?)', [orderId, sellerId]))[0];
    if (!order || (order.buyerId !== userId && sellerId !== userId)) return undefined;
    return order as { id: string; orderNumber: string; buyerId: string };
  };
  app.get('/api/chats', auth, async (q: Request, r: Response) => {
    const me = q.auth!.id;
    const asBuyer = await rows<any>(`SELECT o.id AS orderId,o.order_number AS orderNumber,oi.seller_id AS sellerId,u.name AS otherName,COALESCE(u.avatar_url,'') AS otherAvatar,'buyer' AS myRole,GROUP_CONCAT(oi.item_name SEPARATOR ', ') AS items,UNIX_TIMESTAMP(o.created_at) AS orderTs FROM orders o JOIN order_items oi ON oi.order_id=o.id JOIN users u ON u.id=oi.seller_id WHERE o.buyer_id=? GROUP BY o.id,o.order_number,oi.seller_id,u.name,u.avatar_url,o.created_at`, [me]);
    const asSeller = await rows<any>(`SELECT o.id AS orderId,o.order_number AS orderNumber,oi.seller_id AS sellerId,u.name AS otherName,COALESCE(u.avatar_url,'') AS otherAvatar,'seller' AS myRole,GROUP_CONCAT(oi.item_name SEPARATOR ', ') AS items,UNIX_TIMESTAMP(o.created_at) AS orderTs FROM orders o JOIN order_items oi ON oi.order_id=o.id JOIN users u ON u.id=o.buyer_id WHERE oi.seller_id=? GROUP BY o.id,o.order_number,oi.seller_id,u.name,u.avatar_url,o.created_at`, [me]);
    const threads = [...asBuyer, ...asSeller].slice(0, 100);
    const unread = await rows<any>(`SELECT ref_id AS refId,COUNT(*) AS total FROM notifications WHERE user_id=? AND type='message' AND is_read=0 GROUP BY ref_id`, [me]);
    const out = [];
    for (const t of threads) {
      const last = (await rows<any>('SELECT body,sender_id AS senderId,UNIX_TIMESTAMP(created_at) AS ts FROM order_messages WHERE order_id=? AND seller_id=? ORDER BY created_at DESC LIMIT 1', [t.orderId, t.sellerId]))[0];
      out.push({ orderId: t.orderId, orderNumber: t.orderNumber, sellerId: t.sellerId, otherName: t.otherName, otherAvatar: t.otherAvatar, myRole: t.myRole, items: t.items, lastMessage: last?.body || '', lastSenderId: last?.senderId || null, lastTs: last ? Number(last.ts) : Number(t.orderTs), hasMessages: Boolean(last), unread: Number(unread.find((u) => u.refId === `${t.orderId}:${t.sellerId}`)?.total || 0) });
    }
    out.sort((a, b) => b.lastTs - a.lastTs);
    r.json(out);
  });
  app.get('/api/chats/:orderId/:sellerId/messages', auth, async (q: Request, r: Response) => {
    const order = await participant(q.params.orderId, q.params.sellerId, q.auth!.id);
    if (!order) return r.status(404).json({ message: 'This conversation is not available.' });
    const messages = await rows<any>('SELECT m.id,m.sender_id AS senderId,u.name AS senderName,m.body,UNIX_TIMESTAMP(m.created_at) AS createdTs FROM order_messages m JOIN users u ON u.id=m.sender_id WHERE m.order_id=? AND m.seller_id=? ORDER BY m.created_at ASC,m.id ASC LIMIT 300', [q.params.orderId, q.params.sellerId]);
    await execute(`UPDATE notifications SET is_read=1 WHERE user_id=? AND type='message' AND ref_id=?`, [q.auth!.id, `${q.params.orderId}:${q.params.sellerId}`]);
    r.json(messages.map((m) => ({ ...m, createdTs: Number(m.createdTs), mine: m.senderId === q.auth!.id })));
  });
  app.post('/api/chats/:orderId/:sellerId/messages', auth, messageLimiter, async (q: Request, r: Response, _n?: NextFunction) => {
    const p = z.object({ body: z.string().trim().min(1).max(1000) }).safeParse(q.body); if (!p.success) return r.status(400).json({ message: 'Type a message (up to 1000 characters).' });
    const order = await participant(q.params.orderId, q.params.sellerId, q.auth!.id);
    if (!order) return r.status(404).json({ message: 'This conversation is not available.' });
    const id = uid();
    await execute('INSERT INTO order_messages (id,order_id,seller_id,sender_id,body) VALUES (?,?,?,?,?)', [id, q.params.orderId, q.params.sellerId, q.auth!.id, p.data.body]);
    const recipient = q.auth!.id === order.buyerId ? q.params.sellerId : order.buyerId;
    await notify(recipient, q.auth!.id, 'message', `${q.params.orderId}:${q.params.sellerId}`, `sent you a message about order ${order.orderNumber}: “${p.data.body.slice(0, 80)}”`);
    const me = (await rows<any>('SELECT name FROM users WHERE id=?', [q.auth!.id]))[0];
    r.status(201).json({ id, senderId: q.auth!.id, senderName: me?.name || '', body: p.data.body, createdTs: Math.floor(Date.now() / 1000), mine: true });
  });
}
