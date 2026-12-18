import nodemailer from "nodemailer";
import { env, isProduction } from "../config/env.js";

function createTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }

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

// Sends via SMTP when configured; otherwise prints the link in the dev terminal.
export async function sendPasswordResetEmail(
  to: string,
  token: string
): Promise<void> {
  const baseUrl = env.CLIENT_URL.replace(/\/+$/, "");
  const link = `${baseUrl}/reset-password?token=${token}`;

  if (transporter) {
    await transporter.sendMail({
      from: env.SMTP_FROM,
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