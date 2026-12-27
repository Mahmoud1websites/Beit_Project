import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeCity, getCityVariants } from './cityAliases.js';

describe('normalizeCity', () => {
  it('maps aliases and Arabic names to canonical cities', () => {
    assert.equal(normalizeCity(' Sidon '), 'saida');
    assert.equal(normalizeCity('صيدا'), 'saida');
    assert.equal(normalizeCity('  SoUr '), 'tyre');
  });

  it('collapses whitespace and removes diacritics', () => {
    assert.equal(normalizeCity('  Tripóli   Lebanon '), 'tripoli lebanon');
  });
});

describe('getCityVariants', () => {
  it('returns the variants for a canonical alias', () => {
    const variants = getCityVariants('Sidon');
    assert.ok(variants.includes('saida'));
    assert.ok(variants.includes('sidon'));
    assert.ok(variants.includes('sayda'));
    assert.ok(variants.includes('صيدا'));
  });
});
