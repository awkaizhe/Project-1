import mysql, { Pool } from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

let pool: Pool | undefined;

export function getPool(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'perstyle_ai',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      decimalNumbers: true,
      // Return DATE/DATETIME as plain strings. Without this, mysql2 builds JS Date objects
      // that shift by the server's timezone (e.g. 5 Dec becomes 2026-12-04T16:00:00.000Z in UTC+8).
      dateStrings: true,
    });
  }
  return pool;
}

export async function rows<T = any>(sql: string, values: any[] = []): Promise<T[]> {
  const [result] = await getPool().execute(sql, values);
  return result as T[];
}

export async function execute(sql: string, values: any[] = []) {
  return getPool().execute(sql, values);
}

export async function databaseHealth() {
  await rows('SELECT 1 AS connected');
  return true;
}
