import {
  findAllBuildings,
  insertBuilding,
} from '../repositories/buildingRepository.js';
import type { BuildingRecord, CreateBuildingDto } from '../types/building.js';

export async function listBuildings(): Promise<BuildingRecord[]> {
  return findAllBuildings();
}

export async function addBuilding(
  dto: CreateBuildingDto
): Promise<BuildingRecord> {
  return insertBuilding(dto);
}
