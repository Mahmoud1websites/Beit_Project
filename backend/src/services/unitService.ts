import {
  buildingExists,
  findUnits,
  insertUnit,
  softDeleteUnitById,
  updateUnitById,
} from '../repositories/unitRepository.js';
import type {
  CreateUnitDto,
  UnitRecord,
  UnitStatus,
  UpdateUnitDto,
} from '../types/unit.js';

/** Thrown when the target `buildingId` does not exist or is soft-deleted. */
export class BuildingNotFoundError extends Error {
  constructor() {
    super('Selected building was not found');
  }
}

/** Thrown when `(building_id, unit_number)` violates the unique constraint. */
export class DuplicateUnitError extends Error {
  constructor() {
    super('A unit with this number already exists in the selected building');
  }
}

// PostgreSQL error code 23505 indicates a unique_violation on (building_id, unit_number).
function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  );
}

/** Returns units matching optional building and status filters. */
export async function listUnits(filters: {
  landlordId: string;
  buildingId?: string | undefined;
  status?: UnitStatus | undefined;
}): Promise<UnitRecord[]> {
  return findUnits(filters);
}

/** Validates building ownership/existence and creates a new unit. */
export async function addUnit(
  landlordId: string,
  dto: CreateUnitDto
): Promise<UnitRecord> {
  const exists = await buildingExists(landlordId, dto.buildingId);
  if (!exists) {
    throw new BuildingNotFoundError();
  }

  try {
    return await insertUnit(landlordId, dto);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new DuplicateUnitError();
    }
    throw err;
  }
}

/** Validates target building and updates an existing unit by ID. */
export async function editUnit(
  landlordId: string,
  id: string,
  dto: UpdateUnitDto
): Promise<UnitRecord | null> {
  const exists = await buildingExists(landlordId, dto.buildingId);
  if (!exists) {
    throw new BuildingNotFoundError();
  }

  try {
    return await updateUnitById(landlordId, id, dto);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new DuplicateUnitError();
    }
    throw err;
  }
}

/** Soft-deletes a unit by ID, returning false if it was not found. */
export async function removeUnit(landlordId: string, id: string): Promise<boolean> {
  return softDeleteUnitById(landlordId, id);
}
