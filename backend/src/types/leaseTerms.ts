/** Terms offered to future tenants, for a whole building or one unit. */
export interface LeaseTermsRecord {
  id: string;
  buildingId: string;
  buildingName: string;
  unitId: string | null;
  unitNumber: string | null;
  durationMonths: number;
  deposit: number | null;
  depositMonths: number | null;
  paymentDueDay: number;
  rules: string;
  documentUrl: string | null;
  documentName: string | null;
  updatedAt: string;
}

export interface SaveLeaseTermsDto {
  buildingId: string;
  /** Empty means every unit in the building that has no terms of its own. */
  unitId?: string | null | undefined;
  /** Only for one unit: also updates the unit's advertised rent. */
  monthlyRent?: number | undefined;
  durationMonths: number;
  deposit?: number | null | undefined;
  depositMonths?: number | null | undefined;
  paymentDueDay: number;
  rules: string;
  documentUrl?: string | null | undefined;
  documentName?: string | null | undefined;
}

/** The terms that apply to one unit after building and default values are filled in. */
export interface OfferedTerms {
  durationMonths: number;
  deposit: number;
  paymentDueDay: number;
  rules: string;
  documentUrl: string | null;
  documentName: string | null;
}
