import crypto, { randomBytes } from "node:crypto";
import { type MergeWithCustomizer } from "lodash";
import mergeWith from "lodash/mergeWith";
import type { Session } from "react-router";
import { createSessionStorage, createCookie } from "react-router";
import { flowIds, parsePathname, type FlowId } from "~/domains/flowIds";
import { type UserData } from "~/domains/userData";
import { config } from "~/services/env/env.server";
import { useSecureCookie } from "~/util/useSecureCookie";
import {
  deleteSessionData,
  getDataForSession,
  setDataForSession,
  updateDataForSession,
} from "./storage";
import { CSRFKey } from "~/services/security/csrf/csrfKey";
import { getCSRFFromSession } from "~/services/security/csrf/getCSRFFromSession.server";
import { getFeedbackData } from "~/services/feedback/getFeedbackData";
import { trackingCookieValue } from "~/services/analytics/gdprCookie.server";
import { shouldSetCacheControlHeader } from "~/util/shouldSetCacheControlHeader";
import { cacheControlHeaderKey } from "~/rootHeaders";
import { lastStepKey } from "~/services/flow/constants";
import {
  getLifecycleTimeBySessionUserData,
  getMaxAgeLifecycle,
} from "./lifecycleSession";

export const allSessionUserData = [...flowIds, "main"] as const;
export type SessionUserData = (typeof allSessionUserData)[number];
const fullId = (context: string, id: string) => `${context}_${id}`;

const generateVaultKey = () => crypto.randomBytes(32).toString("hex");

const generateHeader = (cookies: string[]) => {
  const headers = new Headers();
  cookies.forEach((cookie) => headers.append("Set-Cookie", cookie));
  return headers;
};

const getCookie = () =>
  createCookie("__session", {
    secrets: [config().COOKIE_SESSION_SECRET],
    sameSite: "lax",
    httpOnly: true,
    maxAge: getMaxAgeLifecycle(),
    secure: useSecureCookie,
  });

const getVaultCookie = () =>
  createCookie("__vaultKey", {
    secrets: [config().COOKIE_SESSION_SECRET],
    sameSite: "lax",
    httpOnly: true,
    maxAge: getMaxAgeLifecycle(),
    secure: useSecureCookie,
  });

const createScopedStorage = (context: SessionUserData, vaultKey?: string) => {
  const timeToLiveSeconds = getLifecycleTimeBySessionUserData(context);

  return createSessionStorage({
    cookie: getCookie(),
    async createData(data) {
      const uuid = crypto.randomUUID();
      await setDataForSession(
        fullId(context, uuid),
        data,
        timeToLiveSeconds,
        vaultKey,
      );
      return uuid;
    },
    async readData(id) {
      return await getDataForSession(fullId(context, id), vaultKey);
    },
    async updateData(id, data) {
      await updateDataForSession(
        fullId(context, id),
        data,
        timeToLiveSeconds,
        vaultKey,
      );
    },
    async deleteData(id) {
      await deleteSessionData(fullId(context, id));
    },
  });
};

export function getSessionManager(context: SessionUserData) {
  return {
    async getSession(cookieHeader: CookieHeader) {
      const vaultKey: string =
        (await getVaultCookie().parse(cookieHeader ?? null)) ??
        generateVaultKey();

      const storage = createScopedStorage(context, vaultKey);
      const session = await storage.getSession(cookieHeader);
      session.set("__vaultKey", vaultKey); // to pass to commitSession. Should be refactored to add cookieHeader on getSessionManager()
      return session;
    },

    async commitSession(session: Session): Promise<Headers> {
      const vaultKey: string = session.get("__vaultKey");
      session.unset("__vaultKey");
      return generateHeader([
        await createScopedStorage(context, vaultKey).commitSession(session),
        await getVaultCookie().serialize(vaultKey),
      ]);
    },

    async destroySession(session: Session): Promise<Headers> {
      return generateHeader([
        await createScopedStorage(context).destroySession(session),
      ]);
    },
  };
}

export const getSessionData = async (
  flowId: FlowId,
  cookieHeader: CookieHeader,
) => (await getSessionManager(flowId).getSession(cookieHeader)).data;

export const updateSession = (
  session: Session,
  validatedData: UserData,
  mergeCustomizer?: MergeWithCustomizer,
) => {
  const mergedData = mergeWith(session.data, validatedData, mergeCustomizer);
  Object.entries(mergedData).forEach(([key, value]) => {
    session.set(key, value);
  });
};

export const getSessionIdByFlowId = async (
  flowId: FlowId,
  cookieHeader: CookieHeader,
) => (await getSessionManager(flowId).getSession(cookieHeader)).id;

export type CookieHeader = ReturnType<Headers["get"]>;
export const mainSessionFromCookieHeader = async (cookieHeader: CookieHeader) =>
  getSessionManager("main").getSession(cookieHeader);

export const initializeMainSession = async (request: Request, url: URL) => {
  const mainSession = await mainSessionFromCookieHeader(
    request.headers.get("Cookie"),
  );
  const { pathname } = url;

  if (!getCSRFFromSession(mainSession)) {
    mainSession.set(CSRFKey, randomBytes(24).toString("base64"));
  }

  try {
    const { flowId, stepId } = parsePathname(pathname);
    updateSession(mainSession, { [lastStepKey]: { [flowId]: stepId } });
    // oxlint-disable-next-line no-unused-vars
  } catch (err) {} //NOSONAR

  const headers = await getSessionManager("main").commitSession(mainSession);
  const trackingConsent = await trackingCookieValue({ request });

  headers.set(
    cacheControlHeaderKey,
    String(shouldSetCacheControlHeader(pathname, trackingConsent)),
  );

  const feedback = getFeedbackData(mainSession, pathname);
  const csrf = mainSession.get(CSRFKey);
  return {
    headers,
    feedback,
    csrf: Array.isArray(csrf) ? csrf[0] : csrf,
    trackingConsent,
  };
};
