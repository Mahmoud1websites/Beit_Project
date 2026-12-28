import {
  findAllBuildings,
  insertBuilding,
  softDeleteBuildingById,
  updateBuildingById,
} from '../repositories/buildingRepository.js';
import { countActiveLeases, declineRequestsFor } from '../repositories/unitRepository.js';
import { AppError } from '../utils/AppError.js';
import { notifyRentalsDeclined } from './notification.service.js';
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
  if ((await countActiveLeases({ buildingId: id })) > 0) {
    throw new AppError(
      'This building has active leases. End them before deleting the building',
      409
    );
  }
  const deleted = await softDeleteBuildingById(landlordId, id);
  if (deleted) await notifyRentalsDeclined(await declineRequestsFor({ buildingId: id }));
  return deleted;
}
