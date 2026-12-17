import { Pool, type PoolConfig } from 'pg';
import { env } from './env.js';

function buildPoolConfig(connectionString: string): PoolConfig {
  const useSsl =
    connectionString.includes('supabase') || env.nodeEnv === 'production';
  const ssl = useSsl ? { rejectUnauthorized: false } : false;

  const schemeIdx = connectionString.indexOf('://');
  const atIdx = connectionString.lastIndexOf('@');
  if (schemeIdx !== -1 && atIdx > schemeIdx) {
    const credentials = connectionString.slice(schemeIdx + 3, atIdx);
    const target = connectionString.slice(atIdx + 1);
    const colonIdx = credentials.indexOf(':');
    const user =
      colonIdx !== -1
        ? decodeURIComponentSafe(credentials.slice(0, colonIdx))
        : decodeURIComponentSafe(credentials);
    const password =
      colonIdx !== -1
        ? decodeURIComponentSafe(credentials.slice(colonIdx + 1))
        : '';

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

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export const pool = new Pool(buildPoolConfig(env.databaseUrl));
