import { api } from '../../services/api';
import type { ApiResponse } from '../../types/auth.types';

export type PublicUnit = {
  id: string;
  building_id: string;
  unit_number: string;
  unit_type: string;
  floor: number;
  size_m2: number;
  bedrooms: number;
  monthly_rent: number;
  status: string;
  description: string | null;
};

export type PublicBuilding = {
  id: string;
  name: string;
  address: string;
  city: string;
  floors: number;
  created_at: string;
  total_units: number;
  vacant_units: number;
  starting_rent: number | null;
  units: PublicUnit[];
};

export type PublicBuildingsData = {
  buildings: PublicBuilding[];
};

export async function fetchPublicBuildings(): Promise<PublicBuilding[]> {
  const response = await api.get<ApiResponse<PublicBuildingsData>>('/public/buildings');
  return response.data.data.buildings;
}

export const BUILDING_STOCK_PHOTOS: readonly string[] = [
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
];
