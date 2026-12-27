import cron from 'node-cron';
import { syncBilling } from './repositories/billingRepository.js';
import { dispatchDueEmails } from './services/emailOutbox.service.js';
import {
  sendBillReminders,
  sendLeaseEndingReminders,
} from './services/notification.service.js';

const REMINDER_HOUR = 8;

/** Updates leases, bills and late fees, then queues the day's reminders (from 8 AM). */
export async function runDailyWork(now = new Date()): Promise<void> {
  await syncBilling();
  if (now.getHours() >= REMINDER_HOUR) {
    await sendBillReminders();
    await sendLeaseEndingReminders();
  }
}

function logFailure(error: unknown): void {
  console.error('Scheduled work failed:', error);
}

/**
 * Runs hourly instead of once a day so nothing is missed when the server was off or
 * asleep at 8 AM. Repeats are harmless: each fee and each email happens only once.
 */
export function startJobs(): void {
  runDailyWork().catch(logFailure);
  cron.schedule('5 * * * *', () => runDailyWork().catch(logFailure));
  cron.schedule('* * * * *', () => dispatchDueEmails().catch(logFailure));
}
