export type PublicBuildingSearchFilters = {
  city?: string;
  cityVariants: string[];
  minRent?: number;
  maxRent?: number;
  bedrooms?: number;
  vacantOnly: boolean;
  limit: number;
  page: number;
};

export type PublicBuildingSearchResult = {
  id: string;
  name: string;
  address: string;
  city: string;
  floors: number;
  vacantUnits: number;
  minRent: number | null;
  maxRent: number | null;
};

export type PublicBuildingSearchPage = {
  buildings: PublicBuildingSearchResult[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};
