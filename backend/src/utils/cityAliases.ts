const CITY_ALIASES: ReadonlyMap<string, readonly string[]> = new Map([
  ['saida', ['saida', 'sidon', 'sayda', 'صيدا']],
  ['beirut', ['beirut', 'بيروت']],
  ['tripoli', ['tripoli', 'trablous', 'طرابلس']],
  ['tyre', ['tyre', 'tyros', 'sour', 'صور']],
]);

export function normalizeCity(input: string): string {
  const normalized = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

  for (const [canonical, aliases] of CITY_ALIASES) {
    if (
      normalized === canonical ||
      aliases.some((alias) => normalizeCityName(alias) === normalized)
    ) {
      return canonical;
    }
  }

  return normalized;
}

function normalizeCityName(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function getCityVariants(input: string): string[] {
  const normalized = normalizeCity(input);

  for (const [canonical, aliases] of CITY_ALIASES) {
    if (normalized === canonical) {
      return Array.from(
        new Set(aliases.map((alias) => normalizeCityName(alias)))
      );
    }
  }

  return [normalized];
}
