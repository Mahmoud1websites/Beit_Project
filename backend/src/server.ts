import app from './app.js';
import { env } from './config/env.js';
import { testConnection } from './config/db.js';
import { startJobs } from './jobs.js';

async function start() {
  try {
    await testConnection(); // 1. check the database
    app.listen(env.PORT, () => {
      // 2. start listening for requests
      console.log(`Server running on http://localhost:${env.PORT}`);
      startJobs(); // 3. bills, late fees and email reminders
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
