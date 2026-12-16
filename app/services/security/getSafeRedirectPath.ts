/**
 * Resolves an untrusted redirect target against the current request and
 * returns it as a same-origin path (pathname + search + hash).
 * Returns null for empty, unparseable or cross-origin values, e.g.
 * "//evil.example", "/\evil.example" or "https://evil.example".
 */
export function getSafeRedirectPath(
  value: string | null | undefined,
  request: Request,
): string | null {
  if (!value) return null;

  try {
    const requestUrl = new URL(request.url);
    const target = new URL(value, requestUrl);
    if (target.origin !== requestUrl.origin) return null;
    return target.pathname + target.search + target.hash;
  } catch {
    return null;
  }
}
