import { z } from "zod";

const categoryNameEnRule = z
  .string()
  .trim()
  .min(2, "English name must be at least 2 characters")
  .max(100, "English name must be at most 100 characters");

const categoryNameArRule = z
  .string()
  .trim()
  .min(2, "Arabic name must be at least 2 characters")
  .max(100, "Arabic name must be at most 100 characters");

// POST /api/admin/categories
export const createCategorySchema = z.object({
  name_en: categoryNameEnRule,
  name_ar: categoryNameArRule,
  is_active: z.boolean().optional(),
});

// PATCH /api/admin/categories/:id
export const updateCategorySchema = z
  .object({
    name_en: categoryNameEnRule.optional(),
    name_ar: categoryNameArRule.optional(),
    is_active: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.name_en !== undefined ||
      data.name_ar !== undefined ||
      data.is_active !== undefined,
    { message: "Send at least one field to update", path: ["body"] }
  );

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
