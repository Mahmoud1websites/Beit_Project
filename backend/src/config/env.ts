import dotenv from 'dotenv';

// Read the .env file and load its values into process.env
dotenv.config();

// Get a variable that MUST exist. If it is missing, stop the app with a clear message.
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing environment variable: ${name}`);
    process.exit(1);
  }
  return value;
}

function booleanDefault(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  if (value.toLowerCase() === 'true') return true;
  if (value.toLowerCase() === 'false') return false;
  console.error(`${value} is not a valid boolean`);
  process.exit(1);
}

function publicWebUrl(): string {
  const value =
    process.env.PUBLIC_WEB_URL ||
    (process.env.NODE_ENV === 'production'
      ? required('PUBLIC_WEB_URL')
      : 'http://localhost:5173');
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    console.error('PUBLIC_WEB_URL must be a valid URL');
    process.exit(1);
  }

  if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') {
    console.error('PUBLIC_WEB_URL must use HTTPS in production');
    process.exit(1);
  }

  return value.replace(/\/+$/, '');
}

function decodeSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseDbFromUrl(connectionString: string) {
  const schemeIdx = connectionString.indexOf('://');
  const atIdx = connectionString.lastIndexOf('@');
  if (schemeIdx === -1 || atIdx <= schemeIdx) {
    return null;
  }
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
    database: database || 'postgres',
    user,
    password,
  };
}

const databaseUrl = process.env.DATABASE_URL || '';
const parsedDb = databaseUrl ? parseDbFromUrl(databaseUrl) : null;

// All settings in one object. The rest of the app uses this object.
export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 5000,

  DATABASE_URL: databaseUrl,
  DB_HOST: process.env.DB_HOST || parsedDb?.host || required('DB_HOST'),
  DB_PORT: Number(process.env.DB_PORT) || parsedDb?.port || 5432,
  DB_NAME: process.env.DB_NAME || parsedDb?.database || required('DB_NAME'),
  DB_USER: process.env.DB_USER || parsedDb?.user || required('DB_USER'),
  DB_PASSWORD:
    process.env.DB_PASSWORD || parsedDb?.password || required('DB_PASSWORD'),

  JWT_ACCESS_SECRET: required('JWT_ACCESS_SECRET'),
  JWT_ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES || '15m',
  JWT_REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES || '7d',

  CLIENT_URL: (process.env.CLIENT_URL || 'http://localhost:5173').replace(
    /\/+$/,
    ''
  ),
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  PUBLIC_WEB_URL: publicWebUrl(),
  MCP_ENABLED: booleanDefault(process.env.MCP_ENABLED, true),

  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM:
    process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@beit.local',
};

// A secret shorter than 32 characters is too easy to guess
if (env.JWT_ACCESS_SECRET.length < 32) {
  console.error('JWT_ACCESS_SECRET must be at least 32 characters');
  process.exit(1);
}

export const isProduction = env.NODE_ENV === 'production';
