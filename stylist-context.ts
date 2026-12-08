import { rows } from './database/mysql';
import type { PersonalContext } from './local-stylist';

const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const asList = (value: unknown): string[] => {
  try { const v = typeof value === 'string' ? JSON.parse(value) : value; return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
};

/** Everything the built-in stylist is allowed to know about one user, loaded fresh from the database. */
export async function loadPersonalContext(userId: string, currentMessage = ''): Promise<PersonalContext> {
  const [user, wardrobe, outfits, plans, listings, orders, history] = await Promise.all([
    rows<any>('SELECT name,style_preferences FROM users WHERE id=?', [userId]),
    rows<any>('SELECT ci.id,ci.name,ci.category,ci.colour,ci.season,ci.occasion,ci.size,ci.notes,ci.material,ci.wear_count FROM clothing_items ci JOIN wardrobe w ON w.id=ci.wardrobe_id WHERE w.user_id=? ORDER BY ci.created_at DESC LIMIT 200', [userId]),
    rows<any>('SELECT id,name,occasion FROM outfits WHERE user_id=? ORDER BY created_at DESC LIMIT 50', [userId]),
    rows<any>('SELECT ce.planned_date AS d,ce.notes,o.name AS outfitName FROM calendar_entries ce JOIN outfits o ON o.id=ce.outfit_id WHERE ce.user_id=? ORDER BY ce.planned_date', [userId]),
    rows<any>("SELECT p.id,p.name,p.price,p.category,p.colour,p.size,p.item_condition,p.image_url,u.name AS sellerName FROM products p JOIN users u ON u.id=p.seller_id WHERE p.status='active' AND p.seller_id<>? ORDER BY p.created_at DESC LIMIT 300", [userId]),
    rows<any>('SELECT id,order_number,status,total_amount,created_at FROM orders WHERE buyer_id=? ORDER BY created_at DESC LIMIT 1', [userId]),
    rows<any>("SELECT m.message_text FROM chatbot_messages m JOIN chatbot_sessions s ON s.id=m.session_id WHERE s.user_id=? AND m.sender='user' ORDER BY m.created_at DESC LIMIT 60", [userId]),
  ]);
  const outfitItems = outfits.length ? await rows<any>('SELECT oi.outfit_id,ci.name FROM outfit_items oi JOIN clothing_items ci ON ci.id=oi.clothing_item_id WHERE oi.outfit_id IN (' + outfits.map(() => '?').join(',') + ')', outfits.map((o: any) => o.id)).catch(() => []) : [];
  let lastOrder: PersonalContext['lastOrder'];
  if (orders[0]) {
    const items = await rows<any>('SELECT item_name FROM order_items WHERE order_id=?', [orders[0].id]);
    lastOrder = { number: orders[0].order_number, status: String(orders[0].status), date: String(orders[0].created_at).slice(0, 10), total: Number(orders[0].total_amount), items: items.map((i: any) => String(i.item_name)) };
  }
  return {
    name: user[0]?.name || '',
    today: ymd(),
    wardrobe: wardrobe.map((w: any) => ({ id: w.id, name: w.name, category: w.category, colour: w.colour, season: w.season, occasion: w.occasion, size: w.size || undefined, notes: w.notes || undefined, material: w.material || undefined, wearCount: Number(w.wear_count || 0) })),
    outfits: outfits.map((o: any) => ({ name: o.name, occasion: o.occasion, itemNames: outfitItems.filter((x: any) => x.outfit_id === o.id).map((x: any) => String(x.name)) })),
    plans: plans.map((p: any) => ({ date: String(p.d).slice(0, 10), outfitName: p.outfitName, notes: p.notes || undefined })),
    listings: listings.map((l: any) => ({ id: l.id, name: l.name, price: Number(l.price), category: l.category, colour: l.colour, size: l.size, condition: l.item_condition, imageUrl: l.image_url, sellerName: l.sellerName })),
    lastOrder,
    stylePrefs: asList(user[0]?.style_preferences),
    history: history.map((h: any) => String(h.message_text)).reverse().filter((m: string) => m !== currentMessage),
  };
}
