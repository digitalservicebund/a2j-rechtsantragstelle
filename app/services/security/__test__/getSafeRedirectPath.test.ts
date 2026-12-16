import { getSafeRedirectPath } from "../getSafeRedirectPath";

const request = new Request("https://service.justiz.de/some/page");

describe("getSafeRedirectPath", () => {
  it.each([
    "//example.org",
    "/\\example.org",
    "/\t/example.org",
    "https://example.org",
    "http://service.justiz.de/x",
    "javascript:alert(1)",
    "http://[",
    "",
    null,
    undefined,
  ])("rejects %j", (value) => {
    expect(getSafeRedirectPath(value, request)).toBeNull();
  });

  it.each([
    ["/relative/path", "/relative/path"],
    ["/path?x=1#y", "/path?x=1#y"],
    ["https://service.justiz.de/abs", "/abs"],
    ["/a b", "/a%20b"],
  ])("accepts %j as %j", (value, expected) => {
    expect(getSafeRedirectPath(value, request)).toBe(expected);
  });

  // Dot segments normalize to a protocol-relative pathname ("//host"),
  // which a browser would resolve to another origin.
  it.each([
    ["/a/..//example.org", "/example.org"],
    ["/.//example.org", "/example.org"],
    ["/%2e%2e//example.org", "/example.org"],
    ["/a/../\\example.org", "/example.org"],
    ["/a/..///example.org", "/example.org"],
    ["/a/..//example.org?x=1#y", "/example.org?x=1#y"],
  ])("collapses leading slashes of %j to %j", (value, expected) => {
    const result = getSafeRedirectPath(value, request);
    expect(result).toBe(expected);
    expect(new URL(result!, request.url).origin).toBe(
      new URL(request.url).origin,
    );
  });
});
