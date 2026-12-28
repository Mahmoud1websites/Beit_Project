import { z } from "zod";

// ---------- Rules shared by several forms (same rules as the backend) ----------

export const passwordRule = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[0-9]/, "Password must contain a number");

export const emailRule = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(255, "Email is too long");

export const fullNameRule = z
  .string()
  .trim()
  .min(2, "Full name must be at least 2 characters")
  .max(120, "Full name is too long");

export const loginSchema = z.object({
  email: emailRule,
  password: z.string().min(1, "Enter your password"),
});

export const forgotPasswordSchema = z.object({
  email: emailRule,
});

export const resetPasswordSchema = z
  .object({
    password: passwordRule,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// The phone is optional: an empty text box is allowed
export const phoneRule = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^[0-9+\s-]{7,20}$/.test(value),
    "Enter a valid phone number"
  );

// ---------- Register form ----------

export const registerSchema = z
  .object({
    full_name: fullNameRule,
    email: emailRule,
    phone: phoneRule,
    password: passwordRule,
    confirmPassword: z.string().min(1, "Confirm your password"),
    role: z.enum(["landlord", "tenant"], { message: "Choose your role" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
