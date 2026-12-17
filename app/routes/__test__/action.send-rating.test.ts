import { createSession } from "react-router";
import {
  getSessionManager,
  mainSessionFromCookieHeader,
} from "~/services/session.server";
import { CSRFKey } from "~/services/security/csrf/csrfKey";
import { ERROR_MESSAGE_TOKEN_FORM } from "~/services/security/csrf/validatedSession.server";
import { logWarning } from "~/services/logging";
import { action } from "../action.send-rating";
import { mockRouteArgsFromRequest } from "./mockRouteArgsFromRequest";
import {
  assertResponse,
  assertValidationError,
  isResponse,
} from "./isResponse";
import invariant from "tiny-invariant";

const mockCSRFToken = "mockCsrfToken";

vi.mock("~/services/session.server");
vi.mocked(mainSessionFromCookieHeader).mockResolvedValue(
  createSession({ [CSRFKey]: mockCSRFToken }),
);
vi.mock("~/services/logging", () => ({
  logWarning: vi.fn(),
}));
vi.stubEnv("PUBLIC_POSTHOG_API_KEY", "-");

vi.mocked(getSessionManager).mockReturnValue({
  getSession: vi.fn().mockReturnValue({ get: () => ({}), set: vi.fn() }),
  commitSession: vi.fn(),
  destroySession: vi.fn(),
});

const formData = new FormData();
formData.append("wasHelpful", "yes");
formData.append(CSRFKey, mockCSRFToken);

const options = {
  method: "POST",
  body: formData,
};

describe("/action/send-rating route", () => {
  it("returns ok", async () => {
    const request = new Request(
      `http://localhost:3000/action/send-rating?url=/asd&js=true`,
      options,
    );
    const response = await action(mockRouteArgsFromRequest(request));
    invariant(
      !isResponse(response) && "success" in response.data,
      "Expected success field in data",
    );
    expect(response.data.success).toEqual(true);
  });

  it("returns redirect without JS", async () => {
    const ratingPath = "/relative/path#user-feedback-banner";
    const expectedPath = "/relative/path?wasHelpful=yes#user-feedback-banner";
    const request = new Request(
      `http://localhost:3000/action/send-rating?url=${ratingPath}&js=false`,
      options,
    );

    const response = await action(mockRouteArgsFromRequest(request));
    assertResponse(response);
    expect(response.status).toEqual(302);
    expect(response.headers.get("location")).toEqual(expectedPath);
  });

  it("fails for non-relative URLs", async () => {
    const request = new Request(
      `http://localhost:3000/action/send-rating?url=http://external.com&js=false`,
      options,
    );
    const response = await action(mockRouteArgsFromRequest(request));
    invariant(!isResponse(response), "Expected success field in data");
    expect(response.init?.status).toBe(400);
  });

  it.each(["//example.org", "/\\example.org"])(
    "fails for protocol-relative URL %s",
    async (maliciousUrl) => {
      const request = new Request(
        `http://localhost:3000/action/send-rating?url=${encodeURIComponent(maliciousUrl)}&js=false`,
        options,
      );
      const response = await action(mockRouteArgsFromRequest(request));
      invariant(!isResponse(response), "Expected data response");
      expect(response.init?.status).toBe(400);
    },
  );

  it("keeps the redirect on the same origin for dot-segment URLs", async () => {
    const request = new Request(
      `http://localhost:3000/action/send-rating?url=${encodeURIComponent("/a/..//example.org")}&js=false`,
      options,
    );
    const response = await action(mockRouteArgsFromRequest(request));
    assertResponse(response);
    expect(response.status).toEqual(302);
    expect(response.headers.get("location")).toEqual(
      "/example.org?wasHelpful=yes#user-feedback-banner",
    );
  });

  it("fails with 403 if the CSRF token is missing", async () => {
    const bodyWithoutCsrf = new FormData();
    bodyWithoutCsrf.append("wasHelpful", "yes");
    const request = new Request(
      `http://localhost:3000/action/send-rating?url=/asd&js=false`,
      { method: "POST", body: bodyWithoutCsrf },
    );
    const response = await action(mockRouteArgsFromRequest(request)).catch(
      (err) => err,
    );
    expect(response).toBeInstanceOf(Response);
    expect(response.status).toBe(403);
    expect(logWarning).toHaveBeenCalledWith(ERROR_MESSAGE_TOKEN_FORM);
  });

  it("fails if wasHelpful parameter does not exist in the body", async () => {
    const bodyWithoutRating = new FormData();
    bodyWithoutRating.append(CSRFKey, mockCSRFToken);
    const optionsWithoutBody = { method: "POST", body: bodyWithoutRating };

    const request = new Request(
      `http://localhost:3000/action/send-rating?url=/asd&js=true`,
      optionsWithoutBody,
    );

    const response = await action(mockRouteArgsFromRequest(request));
    assertValidationError(response);
    expect(response.init?.status).toBe(422);
  });
});
