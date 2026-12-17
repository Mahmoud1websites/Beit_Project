import { env, isProduction } from "../config/env.js";

// For now the "email" is printed in the terminal.
// Later you can replace the body with a real provider (Resend, SendGrid...).
export async function sendPasswordResetEmail(
  to: string,
  token: string
): Promise<void> {
  const link = `${env.CLIENT_URL}/reset-password?token=${token}`;

  if (isProduction) {
    // Never print reset links in production logs
    console.warn(`No email provider configured. Reset email for ${to} not sent.`);
    return;
  }

  console.log("\n[email] Password reset requested");
  console.log(`[email] To:   ${to}`);
  console.log(`[email] Link: ${link}\n`);
}