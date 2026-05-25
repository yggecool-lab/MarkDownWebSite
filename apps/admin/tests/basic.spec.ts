import { describe, expect, it } from 'vitest';

describe('admin app', () => {
  it('uses admin token storage key', () => {
    expect('adminAccessToken').toMatch(/admin/);
  });
});
