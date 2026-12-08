import fs from 'node:fs';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();
const file = process.argv[2];
if (!file) throw new Error('Usage: node database/run-migration.mjs <migration.sql>');
const connection = await mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
});
await connection.query(fs.readFileSync(file, 'utf8'));
await connection.end();
console.log(`Migration completed: ${file}`);
