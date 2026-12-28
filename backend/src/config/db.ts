import { Pool } from 'pg';
import { env } from './env.js';

// A pool is a small group of database connections that are reused.
export const pool = new Pool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false }, // Supabase requires an encrypted connection
  max: 10, // at most 10 connections at the same time
});

// If a connection drops, print the error instead of crashing the server
pool.on('error', (err) => {
  console.error('Database error:', err.message);
});

// Run any SQL. Example: query("SELECT * FROM users WHERE email = $1", [email])
export async function query(text: string, params: unknown[] = []) {
  return pool.query(text, params);
}

// Check that the database answers
export async function testConnection() {
  const result = await pool.query('SELECT current_database() AS db');
  console.log('Database connected:', result.rows[0].db);
}
