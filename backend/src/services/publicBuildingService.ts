import { getCityVariants, normalizeCity } from '../utils/cityAliases.js';
import { searchPublicBuildingRows } from '../repositories/publicBuildingRepository.js';
import type {
  PublicBuildingSearchFilters,
  PublicBuildingSearchPage,
} from '../types/publicBuilding.js';
import type { PublicBuildingSearchQuery } from '../validators/publicBuildingValidator.js';

export async function searchPublicBuildings(
  query: PublicBuildingSearchQuery
): Promise<PublicBuildingSearchPage> {
  const filters: PublicBuildingSearchFilters = {
    cityVariants: query.city ? getCityVariants(normalizeCity(query.city)) : [],
    vacantOnly: query.vacantOnly,
    limit: query.limit,
    page: query.page,
  };

  if (query.city !== undefined) filters.city = query.city;
  if (query.minRent !== undefined) filters.minRent = query.minRent;
  if (query.maxRent !== undefined) filters.maxRent = query.maxRent;
  if (query.bedrooms !== undefined) filters.bedrooms = query.bedrooms;

  const result = await searchPublicBuildingRows(filters);
  return {
    ...result,
    page: filters.page,
    limit: filters.limit,
    totalPages: Math.ceil(result.total / filters.limit),
  };
}
