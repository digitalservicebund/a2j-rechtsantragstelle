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
    // Dot segments can normalize to "//host" (e.g. "/a/..//evil.example"),
    // which browsers treat as protocol-relative. Collapse leading slashes.
    const pathname = target.pathname.replace(/^\/\/+/, "/");
    return pathname + target.search + target.hash;
  } catch {
    return null;
  }
}
