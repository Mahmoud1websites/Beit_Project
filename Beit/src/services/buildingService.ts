import type { Building, BuildingFormValues } from '../types/landlord';
import { apiClient } from './apiClient';

interface BuildingsListResponse {
  data: Building[];
}

interface BuildingResponse {
  data: Building;
}

export function resolveBuildingImageUrl(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  const apiBase =
    (import.meta.env.VITE_API_URL as string | undefined) ||
    'http://localhost:5000/api';
  const serverOrigin = apiBase.replace(/\/api\/?$/, '');
  return `${serverOrigin}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

function serializeBuildingPayload(values: BuildingFormValues) {
  const floorsTrimmed = values.floors.trim();
  const formData = new FormData();
  formData.append('name', values.name.trim());
  formData.append('address', values.address.trim());
  formData.append('city', values.city.trim());
  formData.append('floors', floorsTrimmed ? String(Number(floorsTrimmed)) : '');
  if (values.imageFile) formData.append('image', values.imageFile);
  return formData;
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
    serializeBuildingPayload(values),
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data.data;
}

export async function updateLandlordBuilding(
  id: string,
  values: BuildingFormValues
): Promise<Building> {
  const response = await apiClient.put<BuildingResponse>(
    `/buildings/${id}`,
    serializeBuildingPayload(values),
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data.data;
}

export async function deleteLandlordBuilding(id: string): Promise<void> {
  await apiClient.delete(`/buildings/${id}`);
}
