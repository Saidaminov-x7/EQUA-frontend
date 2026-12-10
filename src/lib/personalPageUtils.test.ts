import { describe, expect, it } from 'vitest';
import { toIsoDateTime, toLocalDateInput } from './personalPageUtils';

describe('date-only form round trips', () => {
  it('preserves the selected local calendar day through the API ISO timestamp', () => {
    const submitted = toIsoDateTime('2026-12-10T00:00');
    expect(toLocalDateInput(submitted)).toBe('2026-12-10');
  });
});
