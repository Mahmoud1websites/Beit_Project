import dotenv from "dotenv";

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

// All settings in one object. The rest of the app uses this object.
export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 5000,

  DB_HOST: required("DB_HOST"),
  DB_PORT: Number(process.env.DB_PORT) || 5432,
  DB_NAME: required("DB_NAME"),
  DB_USER: required("DB_USER"),
  DB_PASSWORD: required("DB_PASSWORD"),

  JWT_ACCESS_SECRET: required("JWT_ACCESS_SECRET"),
  JWT_ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES || "15m",
  JWT_REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES || "7d",

  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173",
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",

  SMTP_HOST: process.env.SMTP_HOST || "",
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASS: process.env.SMTP_PASS || "",
  SMTP_FROM:
    process.env.SMTP_FROM || process.env.SMTP_USER || "no-reply@beit.local",
};

// A secret shorter than 32 characters is too easy to guess
if (env.JWT_ACCESS_SECRET.length < 32) {
  console.error("JWT_ACCESS_SECRET must be at least 32 characters");
  process.exit(1);
}

export const isProduction = env.NODE_ENV === "production";