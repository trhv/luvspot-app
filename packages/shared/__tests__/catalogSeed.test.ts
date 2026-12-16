import { describe, expect, it } from 'vitest';
import { ADDON_CHIPS, SEED_CATALOG } from '../constants/catalogSeed';

describe('catalog seed integrity', () => {
  it('contains all 12 active Hebrew catalog items with unique IDs and contiguous sort order', () => {
    expect(SEED_CATALOG).toHaveLength(12);

    const ids = new Set(SEED_CATALOG.map((item) => item.itemId));
    expect(ids.size).toBe(12);

    const sortOrders = SEED_CATALOG.map((item) => item.sortOrder);
    expect(sortOrders).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

    const validCategories = new Set([
      'positions',
      'vibes',
      'quickie',
      'surprise',
    ]);

    for (const item of SEED_CATALOG) {
      expect(item.titleHe.trim().length).toBeGreaterThan(0);
      expect(item.descriptionHe.trim().length).toBeGreaterThan(0);
      expect(item.iconName.trim().length).toBeGreaterThan(0);
      expect(validCategories.has(item.category)).toBe(true);
      expect(item.isActive).toBe(true);
    }
  });

  it('contains 6 unique non-empty add-on chips', () => {
    expect(ADDON_CHIPS).toHaveLength(6);
    expect(new Set(ADDON_CHIPS).size).toBe(6);
    for (const chip of ADDON_CHIPS) {
      expect(chip.trim().length).toBeGreaterThan(0);
    }
  });
});
