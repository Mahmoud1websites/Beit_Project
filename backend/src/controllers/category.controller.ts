import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as categoryService from "../services/category.service.js";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../validators/category.validator.js";

// GET /api/admin/categories
export const listCategories = asyncHandler(
  async (req: Request, res: Response) => {
    const rawSearch =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const active =
      req.query.active === "true"
        ? true
        : req.query.active === "false"
          ? false
          : undefined;

    const categories = await categoryService.listCategories({
      search: rawSearch || undefined,
      active,
    });

    res.status(200).json({
      success: true,
      message: "OK",
      data: { categories },
    });
  }
);

// POST /api/admin/categories
export const createCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const category = await categoryService.createCategory(
      req.body as CreateCategoryInput
    );

    res.status(201).json({
      success: true,
      message: "Category created",
      data: { category },
    });
  }
);

// PATCH /api/admin/categories/:id
export const updateCategory = asyncHandler(
  async (req: Request, res: Response) => {
    const category = await categoryService.updateCategory(
      String(req.params.id),
      req.body as UpdateCategoryInput
    );

    res.status(200).json({
      success: true,
      message: "Category updated",
      data: { category },
    });
  }
);

// DELETE /api/admin/categories/:id
export const deleteCategory = asyncHandler(
  async (req: Request, res: Response) => {
    await categoryService.deleteCategory(String(req.params.id));

    res.status(200).json({
      success: true,
      message: "Category deleted",
      data: null,
    });
  }
);
