import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/config/db.js';
import { signAccessToken } from '../src/utils/jwt.js';
import type { Role } from '../src/models/user.model.js';

const dbDir = path.resolve(__dirname, '../db/migrations');

export async function applyMigrations(): Promise<void> {
  const files = fs.readdirSync(dbDir).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) await pool.query(fs.readFileSync(path.join(dbDir, file), 'utf8'));
}

export async function resetDatabase(): Promise<void> {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await pool.query(fs.readFileSync(path.join(__dirname, 'baseSchema.sql'), 'utf8'));
}

export type TestUser = { id: string; email: string; token: string };

let counter = 0;
export async function createUser(role: Role, landlordId: string | null = null): Promise<TestUser> {
  counter += 1;
  const email = `${role}${counter}@example.test`;
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role, landlord_id, is_verified)
     VALUES ($1, $2, 'x', $3, $4, true) RETURNING id`,
    [`${role} ${counter}`, email, role, landlordId]
  );
  const id = result.rows[0].id as string;
  return { id, email, token: signAccessToken({ sub: id, role }) };
}

export async function createBuilding(landlordId: string, rents: number[]) {
  const building = await pool.query(
    `INSERT INTO buildings (landlord_id, name, address, city) VALUES ($1, 'Cedar', 'Street 1', 'Beirut') RETURNING id`,
    [landlordId]
  );
  const id = building.rows[0].id as string;
  const unitIds: string[] = [];
  for (const [index, rent] of rents.entries()) {
    const unit = await pool.query(
      `INSERT INTO units (building_id, unit_number, monthly_rent) VALUES ($1, $2, $3) RETURNING id`,
      [id, String(101 + index), rent]
    );
    unitIds.push(unit.rows[0].id as string);
  }
  return { id, unitIds };
}

export function api(user: TestUser) {
  const send = (method: 'get' | 'post' | 'put' | 'patch' | 'delete') => (url: string, body?: object) => {
    const req = request(app)[method](`/api${url}`).set('Authorization', `Bearer ${user.token}`);
    return body ? req.send(body) : req;
  };
  return { get: send('get'), post: send('post'), put: send('put'), patch: send('patch'), delete: send('delete') };
}

/** `YYYY-MM-DD`, `days` from the database's today. */
export async function day(days: number): Promise<string> {
  const result = await pool.query(`SELECT to_char(CURRENT_DATE + $1::int, 'YYYY-MM-DD') AS d`, [days]);
  return result.rows[0].d as string;
}

export type SentMail = { to: string; raw: string };

/** Minimal mail server that keeps every message. `failNext` rejects that many first. */
export function startMailServer() {
  const mails: SentMail[] = [];
  const state = { failNext: 0 };
  const server = net.createServer((socket) => {
    let to = '';
    let data: string | null = null;
    let buffer = '';
    socket.write('220 test\r\n');
    socket.on('error', () => undefined);
    socket.on('data', (chunk) => {
      buffer += chunk.toString();
      let end: number;
      while ((end = buffer.indexOf('\r\n')) >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (data !== null) {
          if (line === '.') {
            mails.push({ to, raw: data.replace(/=\r\n/g, '') });
            data = null;
            socket.write('250 ok\r\n');
          } else data += `${line}\r\n`;
          continue;
        }
        const command = line.slice(0, 4).toUpperCase();
        if (command === 'EHLO') socket.write('250-test\r\n250 AUTH PLAIN LOGIN\r\n');
        else if (command === 'AUTH') socket.write('235 ok\r\n');
        else if (command === 'RCPT') {
          if (state.failNext > 0) {
            state.failNext -= 1;
            socket.write('451 try later\r\n');
          } else {
            to = /<(.+)>/.exec(line)?.[1] ?? '';
            socket.write('250 ok\r\n');
          }
        } else if (command === 'DATA') {
          data = '';
          socket.write('354 go\r\n');
        } else if (command === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  return {
    mails,
    state,
    start: () => new Promise<void>((resolve) => server.listen(52525, '127.0.0.1', resolve)),
    stop: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

export async function emailKeys(prefix: string): Promise<string[]> {
  const result = await pool.query(
    'SELECT dedupe_key FROM email_outbox WHERE dedupe_key LIKE $1 ORDER BY created_at',
    [`${prefix}%`]
  );
  return result.rows.map((row) => row.dedupe_key as string);
}
