import {
  findAllBuildings,
  insertBuilding,
  softDeleteBuildingById,
  updateBuildingById,
} from '../repositories/buildingRepository.js';
import type {
  BuildingRecord,
  CreateBuildingDto,
  UpdateBuildingDto,
} from '../types/building.js';

export async function listBuildings(): Promise<BuildingRecord[]> {
  return findAllBuildings();
}

export async function addBuilding(
  dto: CreateBuildingDto
): Promise<BuildingRecord> {
  return insertBuilding(dto);
}

export async function editBuilding(
  id: string,
  dto: UpdateBuildingDto
): Promise<BuildingRecord | null> {
  return updateBuildingById(id, dto);
}

export async function removeBuilding(id: string): Promise<boolean> {
  return softDeleteBuildingById(id);
}
