import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();
const pool = mysql.createPool({ host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '', database: process.env.DB_NAME || 'perstyle_ai' });
const accounts = [
  ['Elena Vance', 'elena.vance@example.com', '+60 12-555 0101', 'customer'],
  ['Julian Thorne', 'julian.vintage@example.com', '+60 12-555 0102', 'seller'],
  ['Admin Marcus', 'admin@perstyle.ai', '+60 12-555 0103', 'admin'],
];
for (const [name, email, phone, role] of accounts) {
  const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length) continue;
  const id = crypto.randomUUID();
  await pool.execute('INSERT INTO users (id,name,email,phone,password_hash,role,status,avatar_url,bio,style_preferences) VALUES (?,?,?,?,?,?,?,?,?,?)', [id, name, email, phone, await bcrypt.hash('Password123!', 12), role, 'active', '', '', JSON.stringify([])]);
  await pool.execute(`INSERT INTO ${role === 'admin' ? 'administrators' : `${role}s`} (user_id) VALUES (?)`, [id]);
  await pool.execute('INSERT INTO wardrobe (id,user_id) VALUES (?,?)', [crypto.randomUUID(), id]);
}
await pool.end();
console.log('Demo accounts are ready. All use password Password123!');
