const DEVELOPMENT_SECRET = 'development-only-secret';
const PLACEHOLDER_PREFIXES = ['replace-with', 'change-in', 'change-me', 'development-only'];

/**
 * Resolves the JWT signing secret. Outside production a fixed development secret is
 * allowed; in production a strong, non-placeholder secret is mandatory.
 */
export function resolveJwtSecret(secret: string | undefined, nodeEnv: string | undefined): string {
  if (nodeEnv !== 'production') return secret || DEVELOPMENT_SECRET;

  const isPlaceholder = !secret || PLACEHOLDER_PREFIXES.some((prefix) => secret.startsWith(prefix));
  if (isPlaceholder || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters in production');
  }
  return secret;
}
