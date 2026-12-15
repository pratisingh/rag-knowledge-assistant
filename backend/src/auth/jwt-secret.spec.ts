import { resolveJwtSecret } from './jwt-secret';

describe('resolveJwtSecret', () => {
  const strong = 'x'.repeat(40);

  it('falls back to a development secret outside production', () => {
    expect(resolveJwtSecret(undefined, 'development')).toBe('development-only-secret');
    expect(resolveJwtSecret('custom', undefined)).toBe('custom');
  });

  it('accepts a strong secret in production', () => {
    expect(resolveJwtSecret(strong, 'production')).toBe(strong);
  });

  it.each([undefined, '', 'short', 'replace-with-a-long-random-secret', `change-in-production-${strong}`])(
    'rejects %p in production',
    (secret) => {
      expect(() => resolveJwtSecret(secret, 'production')).toThrow('JWT_SECRET');
    },
  );
});
