import type { Unit, UnitFormValues, UnitStatus } from '../types/landlord';
import { apiClient } from './apiClient';

interface UnitsListResponse {
  data: Unit[];
}

interface UnitResponse {
  data: Unit;
}

function serializeUnitPayload(values: UnitFormValues) {
  return {
    buildingId: values.buildingId,
    unitNumber: values.unitNumber.trim(),
    unitType: values.unitType,
    floor: Number(values.floor),
    sizeM2: values.sizeM2.trim() ? Number(values.sizeM2) : null,
    bedrooms: values.bedrooms.trim() ? Number(values.bedrooms) : null,
    monthlyRent: Number(values.monthlyRent),
    status: values.status,
    description: values.description.trim() || null,
  };
}

export async function fetchLandlordUnits(
  buildingId?: string,
  status?: UnitStatus | 'all'
): Promise<Unit[]> {
  const params: Record<string, string> = {};
  if (buildingId) params.buildingId = buildingId;
  if (status && status !== 'all') params.status = status;

  const response = await apiClient.get<UnitsListResponse>('/units', { params });
  return response.data.data;
}

export async function createLandlordUnit(
  values: UnitFormValues
): Promise<Unit> {
  const response = await apiClient.post<UnitResponse>(
    '/units',
    serializeUnitPayload(values)
  );
  return response.data.data;
}

export async function updateLandlordUnit(
  id: string,
  values: UnitFormValues
): Promise<Unit> {
  const response = await apiClient.put<UnitResponse>(
    `/units/${id}`,
    serializeUnitPayload(values)
  );
  return response.data.data;
}

export async function deleteLandlordUnit(id: string): Promise<void> {
  await apiClient.delete(`/units/${id}`);
}
