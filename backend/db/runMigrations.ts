import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { Pool, type PoolConfig } from 'pg';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(currentDir, '../.env') });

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

async function run(): Promise<void> {
  const migrationsDir = path.resolve(currentDir, 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    console.log(`Applying migration: ${file}`);
    await pool.query(sql);
  }

  console.log('Migrations applied successfully.');
}

run()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
