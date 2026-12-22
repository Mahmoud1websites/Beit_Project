import { AppError } from "../utils/AppError.js";
import * as categoryRepository from "../repositories/category.repository.js";
import type { TicketCategory } from "../repositories/category.repository.js";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../validators/category.validator.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function findCategoryOrThrow(id: string): Promise<TicketCategory> {
  if (!UUID_RE.test(id)) {
    throw new AppError("Category not found", 404);
  }
  const category = await categoryRepository.findCategoryById(id);
  if (!category) {
    throw new AppError("Category not found", 404);
  }
  return category;
}

export async function listCategories(filters: {
  search?: string | undefined;
  active?: boolean | undefined;
}): Promise<TicketCategory[]> {
  return categoryRepository.listCategories(filters);
}

export async function createCategory(
  input: CreateCategoryInput
): Promise<TicketCategory> {
  const duplicate = await categoryRepository.findDuplicateCategory(
    input.name_en,
    input.name_ar
  );
  if (duplicate) {
    throw new AppError("A category with this name already exists", 409);
  }

  try {
    return await categoryRepository.createCategory({
      name_en: input.name_en,
      name_ar: input.name_ar,
      is_active: input.is_active ?? true,
    });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new AppError("A category with this name already exists", 409);
    }
    throw error;
  }
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput
): Promise<TicketCategory> {
  const existing = await findCategoryOrThrow(id);

  const name_en = input.name_en ?? existing.name_en;
  const name_ar = input.name_ar ?? existing.name_ar;
  const is_active = input.is_active ?? existing.is_active;

  const duplicate = await categoryRepository.findDuplicateCategory(
    name_en,
    name_ar,
    id
  );
  if (duplicate) {
    throw new AppError("A category with this name already exists", 409);
  }

  try {
    return await categoryRepository.updateCategory(id, {
      name_en,
      name_ar,
      is_active,
    });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new AppError("A category with this name already exists", 409);
    }
    throw error;
  }
}

export async function deleteCategory(id: string): Promise<void> {
  await findCategoryOrThrow(id);

  const ticketCount = await categoryRepository.countTicketsUsingCategory(id);
  if (ticketCount > 0) {
    throw new AppError(
      "Cannot delete category because it is used by existing tickets. Deactivate it instead.",
      409
    );
  }

  try {
    await categoryRepository.deleteCategory(id);
  } catch (error) {
    if ((error as { code?: string }).code === "23503") {
      throw new AppError(
        "Cannot delete category because it is used by existing tickets. Deactivate it instead.",
        409
      );
    }
    throw error;
  }
}
