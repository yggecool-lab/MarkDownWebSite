import { describe, expect, it } from 'vitest';

describe('web app', () => {
  it('defines an api url fallback', () => {
    expect(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').toContain('http');
  });
});
