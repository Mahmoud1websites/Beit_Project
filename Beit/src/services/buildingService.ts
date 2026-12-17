import type { Building, BuildingFormValues } from '../types/landlord';
import { apiClient } from './apiClient';

interface BuildingsListResponse {
  data: Building[];
}

interface BuildingResponse {
  data: Building;
}

function serializeBuildingPayload(values: BuildingFormValues) {
  const floorsTrimmed = values.floors.trim();
  return {
    name: values.name.trim(),
    address: values.address.trim(),
    city: values.city.trim(),
    floors: floorsTrimmed ? Number(floorsTrimmed) : null,
  };
}

export async function fetchLandlordBuildings(): Promise<Building[]> {
  const response = await apiClient.get<BuildingsListResponse>('/buildings');
  return response.data.data;
}

export async function createLandlordBuilding(
  values: BuildingFormValues
): Promise<Building> {
  const response = await apiClient.post<BuildingResponse>(
    '/buildings',
    serializeBuildingPayload(values)
  );
  return response.data.data;
}

export async function updateLandlordBuilding(
  id: string,
  values: BuildingFormValues
): Promise<Building> {
  const response = await apiClient.put<BuildingResponse>(
    `/buildings/${id}`,
    serializeBuildingPayload(values)
  );
  return response.data.data;
}

export async function deleteLandlordBuilding(id: string): Promise<void> {
  await apiClient.delete(`/buildings/${id}`);
}
