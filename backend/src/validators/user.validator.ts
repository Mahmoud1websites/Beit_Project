import { z } from "zod";
import { passwordRule } from "./auth.validator.js";

// PUT /api/users/me  (name, phone, and/or password change)
export const updateProfileSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(120, "Full name is too long")
      .optional(),
    // null removes the phone number
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\s-]{7,20}$/, "Enter a valid phone number")
      .nullable()
      .optional(),
    current_password: z.string().min(1, "Current password is required").optional(),
    new_password: passwordRule.optional(),
  })
  .refine(
    (data) => data.new_password === undefined || data.current_password !== undefined,
    {
      message: "Current password is required to set a new password",
      path: ["current_password"],
    }
  )
  .refine(
    (data) =>
      data.full_name !== undefined ||
      data.phone !== undefined ||
      data.new_password !== undefined,
    { message: "Send at least one field to update", path: ["body"] }
  );

// PATCH /api/admin/landlords/:id/verify
export const verifyLandlordSchema = z.object({
  verified: z.boolean(),
});

// PATCH /api/admin/landlords/:id/status  (suspend or re-activate)
export const landlordStatusSchema = z
  .object({
    is_active: z.boolean(),
    reason: z.string().trim().max(500, "Reason is too long").optional(),
  })
  .refine(
    (data) =>
      data.is_active === true ||
      (typeof data.reason === "string" && data.reason.length >= 3),
    {
      message: "A suspension reason of at least 3 characters is required",
      path: ["reason"],
    }
  );

// POST /api/users/technicians
export const createTechnicianSchema = z.object({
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
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{7,20}$/, "Enter a valid phone number")
    .optional(),
  password: passwordRule,
});

// PATCH /api/users/technicians/:id  (B14: edit name and phone)
export const updateTechnicianSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(120, "Full name is too long")
      .optional(),
    // null removes the phone number
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\s-]{7,20}$/, "Enter a valid phone number")
      .nullable()
      .optional(),
  })
  .refine((data) => data.full_name !== undefined || data.phone !== undefined, {
    message: "Send at least one field to update",
    path: ["body"],
  });

// PATCH /api/users/technicians/:id/status  (B14: deactivate or re-activate)
export const technicianStatusSchema = z.object({
  is_active: z.boolean(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type VerifyLandlordInput = z.infer<typeof verifyLandlordSchema>;
export type LandlordStatusInput = z.infer<typeof landlordStatusSchema>;
export type CreateTechnicianInput = z.infer<typeof createTechnicianSchema>;
export type UpdateTechnicianInput = z.infer<typeof updateTechnicianSchema>;
export type TechnicianStatusInput = z.infer<typeof technicianStatusSchema>;