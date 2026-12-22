import crypto from 'node:crypto';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { Pool, type PoolConfig } from 'pg';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set in backend/.env');
}

function decodeSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function buildConfig(connectionString: string): PoolConfig {
  const useSsl =
    connectionString.includes('supabase') ||
    process.env.NODE_ENV === 'production';
  const ssl = useSsl ? { rejectUnauthorized: false } : false;

  const schemeIdx = connectionString.indexOf('://');
  const atIdx = connectionString.lastIndexOf('@');
  if (schemeIdx !== -1 && atIdx > schemeIdx) {
    const credentials = connectionString.slice(schemeIdx + 3, atIdx);
    const target = connectionString.slice(atIdx + 1);
    const colonIdx = credentials.indexOf(':');
    const user =
      colonIdx !== -1
        ? decodeSafe(credentials.slice(0, colonIdx))
        : decodeSafe(credentials);
    const password =
      colonIdx !== -1 ? decodeSafe(credentials.slice(colonIdx + 1)) : '';
    const slashIdx = target.indexOf('/');
    const hostPort = slashIdx !== -1 ? target.slice(0, slashIdx) : target;
    const dbAndQuery = slashIdx !== -1 ? target.slice(slashIdx + 1) : 'postgres';
    const qIdx = dbAndQuery.indexOf('?');
    const database = qIdx !== -1 ? dbAndQuery.slice(0, qIdx) : dbAndQuery;
    const portIdx = hostPort.lastIndexOf(':');
    const host = portIdx !== -1 ? hostPort.slice(0, portIdx) : hostPort;
    const port = portIdx !== -1 ? Number(hostPort.slice(portIdx + 1)) : 5432;

    return {
      host,
      port: Number.isFinite(port) ? port : 5432,
      user,
      password,
      database: database || 'postgres',
      ssl,
    };
  }

  return { connectionString, ssl };
}

const pool = new Pool(buildConfig(databaseUrl));

async function seedLandlord(): Promise<void> {
  const existing = await pool.query<{ id: string }>(
    `SELECT id FROM users WHERE role = 'landlord' AND is_active = true LIMIT 1`
  );
  if (existing.rows.length > 0) {
    console.log('Landlord user already exists:', existing.rows[0]?.id);
    return;
  }

  const passwordHash = await bcrypt.hash(crypto.randomUUID(), 10);
  const result = await pool.query<{ id: string }>(
    `INSERT INTO users (full_name, email, password_hash, phone, role, is_verified, is_active)
     VALUES ($1, $2, $3, $4, 'landlord', true, true)
     RETURNING id`,
    ['Rami Mansour', 'landlord@beit.com', passwordHash, '+96170000001']
  );

  console.log('Seeded landlord user:', result.rows[0]?.id);
}

seedLandlord()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
