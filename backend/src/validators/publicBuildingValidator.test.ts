import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { publicBuildingSearchSchema } from './publicBuildingValidator.js';

describe('publicBuildingSearchSchema', () => {
  it('accepts valid filters and applies defaults', () => {
    const parsed = publicBuildingSearchSchema.parse({
      city: '  Saida ',
      bedrooms: '2',
      vacantOnly: 'true',
    });

    assert.equal(parsed.city, 'Saida');
    assert.equal(parsed.bedrooms, 2);
    assert.equal(parsed.vacantOnly, true);
    assert.equal(parsed.limit, 10);
    assert.equal(parsed.page, 1);
  });

  it('rejects an inverted rent range', () => {
    const result = publicBuildingSearchSchema.safeParse({
      minRent: '800',
      maxRent: '500',
    });

    assert.equal(result.success, false);
  });

  it('rejects an empty city and limit above 20', () => {
    assert.equal(publicBuildingSearchSchema.safeParse({ city: '' }).success, false);
    assert.equal(
      publicBuildingSearchSchema.safeParse({ limit: '21' }).success,
      false
    );
  });
});
