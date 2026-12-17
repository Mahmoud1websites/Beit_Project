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

export class BuildingNotFoundError extends Error {
  constructor() {
    super('Selected building was not found');
  }
}

export class DuplicateUnitError extends Error {
  constructor() {
    super('A unit with this number already exists in the selected building');
  }
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  );
}

export async function listUnits(filters: {
  buildingId?: string | undefined;
  status?: UnitStatus | undefined;
}): Promise<UnitRecord[]> {
  return findUnits(filters);
}

export async function addUnit(dto: CreateUnitDto): Promise<UnitRecord> {
  const exists = await buildingExists(dto.buildingId);
  if (!exists) {
    throw new BuildingNotFoundError();
  }

  try {
    return await insertUnit(dto);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new DuplicateUnitError();
    }
    throw err;
  }
}

export async function editUnit(
  id: string,
  dto: UpdateUnitDto
): Promise<UnitRecord | null> {
  const exists = await buildingExists(dto.buildingId);
  if (!exists) {
    throw new BuildingNotFoundError();
  }

  try {
    return await updateUnitById(id, dto);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new DuplicateUnitError();
    }
    throw err;
  }
}

export async function removeUnit(id: string): Promise<boolean> {
  return softDeleteUnitById(id);
}
