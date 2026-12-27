// The tests wipe their database, so they only accept a local one given on purpose.
// They never use the database from `.env`.
const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error(
    'Set TEST_DATABASE_URL to an empty local PostgreSQL database (with SSL on) to run the tests.'
  );
}
const parsed = new URL(url);
if (!['localhost', '127.0.0.1'].includes(parsed.hostname)) {
  throw new Error('TEST_DATABASE_URL must point to localhost. The tests erase all its data.');
}

Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: '',
  DB_HOST: parsed.hostname,
  DB_PORT: parsed.port || '5432',
  DB_NAME: parsed.pathname.slice(1),
  DB_USER: decodeURIComponent(parsed.username),
  DB_PASSWORD: decodeURIComponent(parsed.password),
  JWT_ACCESS_SECRET: 'test-secret-test-secret-test-secret-1234',
  CLIENT_URL: 'http://localhost:5173',
  // A mail server started inside the test. Nothing leaves this computer.
  SMTP_HOST: '127.0.0.1',
  SMTP_PORT: '52525',
  SMTP_USER: 'beit@example.test',
  SMTP_PASS: 'test',
  SMTP_FROM: 'beit@example.test',
  EMAIL_NOTIFICATIONS: 'true',
});
