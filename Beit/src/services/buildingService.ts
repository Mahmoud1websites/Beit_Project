import type { Building, BuildingFormValues } from '../types/landlord';
import { apiClient } from './apiClient';

interface BuildingsListResponse {
  data: Building[];
}

interface BuildingResponse {
  data: Building;
}

export async function fetchLandlordBuildings(): Promise<Building[]> {
  const response = await apiClient.get<BuildingsListResponse>('/buildings');
  return response.data.data;
}

export async function createLandlordBuilding(
  values: BuildingFormValues
): Promise<Building> {
  const floorsTrimmed = values.floors.trim();
  const payload = {
    name: values.name.trim(),
    address: values.address.trim(),
    city: values.city.trim(),
    floors: floorsTrimmed ? Number(floorsTrimmed) : null,
  };
  const response = await apiClient.post<BuildingResponse>('/buildings', payload);
  return response.data.data;
}
