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

export async function listBuildings(landlordId: string): Promise<BuildingRecord[]> {
  return findAllBuildings(landlordId);
}

export async function addBuilding(
  landlordId: string,
  dto: CreateBuildingDto
): Promise<BuildingRecord> {
  return insertBuilding(landlordId, dto);
}

export async function editBuilding(
  landlordId: string,
  id: string,
  dto: UpdateBuildingDto
): Promise<BuildingRecord | null> {
  return updateBuildingById(landlordId, id, dto);
}

export async function removeBuilding(landlordId: string, id: string): Promise<boolean> {
  return softDeleteBuildingById(landlordId, id);
}
