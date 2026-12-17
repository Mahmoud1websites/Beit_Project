export interface BuildingRecord {
  id: string;
  landlordId: string;
  name: string;
  address: string;
  city: string;
  floors: number | null;
  unitCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBuildingDto {
  landlordId?: string | undefined;
  name: string;
  address: string;
  city: string;
  floors?: number | null | undefined;
}

export interface UpdateBuildingDto {
  name: string;
  address: string;
  city: string;
  floors?: number | null | undefined;
}
