export type RentalRequestStatus = 'pending' | 'accepted' | 'rejected';

export interface RentalRequestRecord {
  id: string;
  unitId: string;
  unitNumber: string;
  unitType: string;
  buildingId: string;
  buildingName: string;
  monthlyRent: number;
  unitStatus: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhone: string | null;
  status: RentalRequestStatus;
  createdAt: string;
  updatedAt: string;
}
