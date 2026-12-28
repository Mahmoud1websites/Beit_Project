export interface BuildingRecord {
  id: string;
  landlordId: string;
  name: string;
  address: string;
  city: string;
  imageUrl: string | null;
  floors: number | null;
  unitCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBuildingDto {
  name: string;
  address: string;
  city: string;
  floors?: number | null | undefined;
  imageUrl?: string | null | undefined;
}

export interface UpdateBuildingDto {
  name: string;
  address: string;
  city: string;
  floors?: number | null | undefined;
  imageUrl?: string | null | undefined;
}
