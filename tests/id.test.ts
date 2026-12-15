import { describe, it, expect } from 'vitest';
import { createId } from '../src/utils/id';

describe('createId', () => {
  it('returns unique non-empty strings', () => {
    const a = createId();
    const b = createId();
    expect(a.length).toBeGreaterThan(0);
    expect(a).not.toBe(b);
  });
});
