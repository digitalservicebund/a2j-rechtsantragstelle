import { data, redirect } from "react-router";
import { action } from "~/routes/action.send-email";
import { logWarning } from "~/services/logging";
import { CSRFKey } from "~/services/security/csrf/csrfKey";
import { ERROR_MESSAGE_TOKEN_FORM } from "~/services/security/csrf/validatedSession.server";
import { mockRouteArgsFromRequest } from "./mockRouteArgsFromRequest";

vi.mock("react-router");
vi.mock("~/services/analytics/gdprCookie.server", () => ({
  consentCookieFromRequest: vi.fn(() => ({})),
}));
vi.mock("~/services/logging", () => ({
  logWarning: vi.fn(),
}));

const mockCSRFToken = "mockCsrfToken";
const setSessionMock = vi.fn();
const commitSessionMock = vi.fn();
vi.mock("~/services/session.server", () => ({
  getSessionManager: vi.fn(() => ({
    getSession: vi.fn(() => ({
      set: setSessionMock,
    })),
    commitSession: commitSessionMock,
  })),
  mainSessionFromCookieHeader: vi.fn(() =>
    Promise.resolve({
      get: (key: string) => (key === CSRFKey ? mockCSRFToken : undefined),
    }),
  ),
}));

const redirectMock = vi.mocked(redirect);
const dataMock = vi.mocked(data);
const redirFunc = vi.fn();

const fetchMock = vi.fn();
globalThis.fetch = fetchMock;
const mockUrl = "/flowId/stepId";

const buildRequest = (fields: Record<string, string>) => {
  const formData = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    formData.append(key, value);
  });
  return new Request("http://localhost:3000/action/send-email", {
    method: "post",
    body: formData,
  });
};

describe("/action/send-email route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    redirectMock.mockImplementation(redirFunc);
  });

  it("should return a validation error for an invalid email", async () => {
    const request = buildRequest({
      _url: mockUrl,
      email: "doesntWork@",
      [CSRFKey]: mockCSRFToken,
    });
    await action(mockRouteArgsFromRequest(request));
    expect(redirFunc).toHaveBeenCalledWith(`${mockUrl}?invalid`);
  });

  it("should make a call to the formbricks api given a valid email", async () => {
    fetchMock.mockResolvedValue({ ok: true });
    const request = buildRequest({
      _url: mockUrl,
      email: "hello@world.com",
      [CSRFKey]: mockCSRFToken,
    });
    await action(mockRouteArgsFromRequest(request));
    expect(fetchMock).toHaveBeenCalled();
    expect(redirFunc).toHaveBeenCalledWith(`${mockUrl}?success`, {
      headers: undefined,
    });
  });

  it("should return an error if the formbricks api call fails", async () => {
    fetchMock.mockResolvedValue({ ok: false });
    const request = buildRequest({
      _url: mockUrl,
      email: "hello@world.com",
      [CSRFKey]: mockCSRFToken,
    });
    await action(mockRouteArgsFromRequest(request));
    expect(redirFunc).toHaveBeenCalledWith(`${mockUrl}?error`);
  });

  it.each(["//example.org", "https://example.org", "/\\example.org"])(
    "should return 400 for the redirect target %s",
    async (maliciousUrl) => {
      const request = buildRequest({
        _url: maliciousUrl,
        email: "doesntWork@",
        [CSRFKey]: mockCSRFToken,
      });
      await action(mockRouteArgsFromRequest(request));
      expect(dataMock).toHaveBeenCalledWith(
        { success: false },
        { status: 400 },
      );
      expect(redirFunc).not.toHaveBeenCalled();
    },
  );

  it("should return 400 if _url is missing", async () => {
    const request = buildRequest({
      email: "doesntWork@",
      [CSRFKey]: mockCSRFToken,
    });
    await action(mockRouteArgsFromRequest(request));
    expect(dataMock).toHaveBeenCalledWith({ success: false }, { status: 400 });
    expect(redirFunc).not.toHaveBeenCalled();
  });

  it("should fail with 403 if the CSRF token is missing", async () => {
    const request = buildRequest({ _url: mockUrl, email: "hello@world.com" });
    const response = await action(mockRouteArgsFromRequest(request)).catch(
      (err) => err,
    );
    expect(response).toBeInstanceOf(Response);
    expect(response.status).toBe(403);
    expect(logWarning).toHaveBeenCalledWith(ERROR_MESSAGE_TOKEN_FORM);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
