import type { PublicUnit } from '../../features/home/discoverApi';
import type { UnitType } from '../../types/landlord';
import { getUnitTypeLabel } from '../../utils/unitValidation';

/** The rules the server offers when a landlord has not written any. */
const DEFAULT_RULES: readonly [english: string, arabic: string][] = [
  [
    'Monthly rent is due on the agreed payment day each month without delay.',
    'يستحق الإيجار الشهري في اليوم المحدد من كل شهر دون تأخير.',
  ],
  [
    'Subletting or transferring the unit to third parties without written landlord approval is prohibited.',
    'يُمنع التأجير من الباطن أو التنازل عن الوحدة للغير دون موافقة خطية من المالك.',
  ],
  [
    'Tenant must keep the unit clean, avoid structural alterations, and report maintenance issues promptly.',
    'يلتزم المستأجر بالمحافظة على الوحدة وعدم إجراء تعديلات إنشائية والإبلاغ الفوري عن الأعطال.',
  ],
];

function writeDefaultRules(isRtl: boolean): string {
  return DEFAULT_RULES.map((rule, i) => `${i + 1}. ${rule[isRtl ? 1 : 0]}`).join('\n');
}

/**
 * The standard rules can be read in both languages. Rules a landlord wrote
 * stay exactly as they were written.
 */
export function showLeaseRules(rules: string, isRtl: boolean): string {
  return rules.trim() === writeDefaultRules(!isRtl) ? writeDefaultRules(isRtl) : rules;
}

const UNIT_TYPES: readonly string[] = ['apartment', 'studio', 'office', 'shop'];

export function getPublicUnitTypeLabel(unitType: string, isRtl: boolean): string {
  return UNIT_TYPES.includes(unitType)
    ? getUnitTypeLabel(unitType as UnitType, isRtl)
    : unitType;
}

export function getBedroomsLabel(bedrooms: number | null, isRtl: boolean): string {
  if (!bedrooms) return isRtl ? 'بدون غرفة نوم منفصلة' : 'No separate bedroom';
  if (isRtl) {
    if (bedrooms === 1) return 'غرفة نوم واحدة';
    if (bedrooms === 2) return 'غرفتا نوم';
    return `${bedrooms} غرف نوم`;
  }
  return bedrooms === 1 ? '1 bedroom' : `${bedrooms} bedrooms`;
}

export function isAvailable(unit: PublicUnit): boolean {
  return unit.status === 'vacant';
}

export interface CityOption {
  key: string;
  name: string;
}

/** The same key for every way a landlord typed a city, so "Saida" and "saida" match. */
export function getCityKey(city: string): string {
  return city.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Each city once, with a capital at the start of every word. */
export function listCities(cities: string[]): CityOption[] {
  const keys = [...new Set(cities.map(getCityKey).filter(Boolean))].sort();
  return keys.map((key) => ({
    key,
    name: key.replace(/(^|[\s-])(\p{L})/gu, (_, before: string, letter: string) =>
      before + letter.toUpperCase()
    ),
  }));
}
