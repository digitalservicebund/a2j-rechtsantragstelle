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
});
