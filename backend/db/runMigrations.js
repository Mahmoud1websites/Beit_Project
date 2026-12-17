"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const dotenv_1 = __importDefault(require("dotenv"));
const pg_1 = require("pg");
dotenv_1.default.config({ path: node_path_1.default.resolve(__dirname, '../.env') });
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set in backend/.env');
}
const useSsl = databaseUrl.includes('supabase') || process.env.NODE_ENV === 'production';
const pool = new pg_1.Pool({
    connectionString: databaseUrl,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
});
async function run() {
    const migrationsDir = node_path_1.default.resolve(__dirname, 'migrations');
    const files = node_fs_1.default
        .readdirSync(migrationsDir)
        .filter((f) => f.endsWith('.sql'))
        .sort();
    for (const file of files) {
        const sql = node_fs_1.default.readFileSync(node_path_1.default.join(migrationsDir, file), 'utf8');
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
//# sourceMappingURL=runMigrations.js.map