import { z } from "zod";

// Password rules, reused by register, reset password, profile and the admin seed
export const passwordRule = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[0-9]/, "Password must contain a number");

// Rules for POST /api/auth/register
export const registerSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name is too long"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .max(255, "Email is too long"),
  password: passwordRule,
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{7,20}$/, "Enter a valid phone number")
    .optional(),
  role: z.enum(["landlord", "tenant"]),
});

// Rules for POST /api/auth/login
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

// Rules for POST /api/auth/forgot-password
export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

// Rules for POST /api/auth/reset-password
export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, "Token is required").max(200, "Invalid token"),
  password: passwordRule,
});

// Rules for POST /api/auth/google
export const googleAuthSchema = z.object({
  credential: z.string().trim().min(1, "Google credential is required"),
  role: z.enum(["landlord", "tenant"]).optional(),
});

// TypeScript types created from the schemas
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type GoogleAuthInput = z.infer<typeof googleAuthSchema>;