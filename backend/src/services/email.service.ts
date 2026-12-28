import nodemailer from "nodemailer";
import { env, isProduction } from "../config/env.js";

function createTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }

  // Google shows app passwords in groups of four; the spaces are not part of them.
  const pass =
    env.SMTP_HOST === "smtp.gmail.com"
      ? env.SMTP_PASS.replace(/\s+/g, "")
      : env.SMTP_PASS;

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass,
    },
  });
}

const transporter = createTransporter();

export const isEmailConfigured = transporter !== null;

export async function sendEmail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  if (!transporter) throw new Error("SMTP is not configured");
  await transporter.sendMail({ from: env.SMTP_FROM, ...message });
}

// Sends via SMTP when configured; otherwise prints the link in the dev terminal.
export async function sendPasswordResetEmail(
  to: string,
  token: string
): Promise<void> {
  const baseUrl = env.CLIENT_URL.replace(/\/+$/, "");
  const link = `${baseUrl}/reset-password?token=${token}`;

  if (isEmailConfigured) {
    await sendEmail({
      to,
      subject: "Reset your Beit password",
      text: `Reset your Beit password using this link (expires in 30 minutes):\n\n${link}`,
      html: `<p>Reset your Beit password using the link below (expires in 30 minutes):</p><p><a href="${link}">${link}</a></p>`,
    });
    return;
  }

  if (isProduction) {
    // Never print reset links in production logs
    console.warn(`No email provider configured. Reset email for ${to} not sent.`);
    return;
  }

  console.log("\n[email] Password reset requested (SMTP not configured)");
  console.log(`[email] To:   ${to}`);
  console.log(`[email] Link: ${link}\n`);
}
