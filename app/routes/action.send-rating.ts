import { parseFormData, validationError } from "@rvf/react-router";
import type { ActionFunctionArgs, Session, SessionData } from "react-router";
import { data, redirect } from "react-router";
import { z } from "zod";
import { USER_FEEDBACK_ID } from "~/components/content/userFeedback";
import { userRatingFieldname } from "~/components/content/userFeedback/RatingBox";
import { flowIdFromPathname } from "~/domains/flowIds";
import { sendCustomAnalyticsEvent } from "~/services/analytics/customEvent";
import { updateBannerState } from "~/services/feedback/updateBannerState";
import { logWarning } from "~/services/logging";
import { validatedSession } from "~/services/security/csrf/validatedSession.server";
import { getSafeRedirectPath } from "~/services/security/getSafeRedirectPath";
import { getSessionManager } from "~/services/session.server";

export const loader = () => redirect("/");

const actionSendRatingSchema = z.object({ wasHelpful: z.enum(["yes", "no"]) });

const updateRatingWasHepful = (
  session: Session<SessionData, SessionData>,
  wasHelpful: "yes" | "no",
  url: string,
) => {
  const userRatingsWasHelpful =
    (session.get(userRatingFieldname) as Record<string, boolean>) ?? {};
  userRatingsWasHelpful[url] = wasHelpful === "yes";
  session.set(userRatingFieldname, userRatingsWasHelpful);
};

export const action = async ({ request, url }: ActionFunctionArgs) => {
  const resultValidatedSession = await validatedSession(request);
  if (resultValidatedSession.isErr) {
    logWarning(resultValidatedSession.error);
    throw new Response(null, { status: 403 });
  }
  const { searchParams } = url;
  const safeUrl = getSafeRedirectPath(searchParams.get("url"), request);
  if (!safeUrl) return data({ success: false }, { status: 400 });

  const formData = await request.formData();
  const {
    error,
    submittedData,
    data: feedbackData,
  } = await parseFormData(formData, actionSendRatingSchema);
  if (error) {
    return validationError(error, submittedData);
  }

  const { getSession, commitSession } = getSessionManager("main");
  const session = await getSession(request.headers.get("Cookie"));
  updateRatingWasHepful(session, feedbackData.wasHelpful, safeUrl);
  updateBannerState(session, "showFeedback", safeUrl);

  sendCustomAnalyticsEvent({
    eventName: "rating given",
    request,
    properties: {
      wasHelpful: feedbackData.wasHelpful === "yes",
      url: safeUrl,
      flowId: flowIdFromPathname(safeUrl) ?? "",
    },
    url,
  });

  searchParams.set("wasHelpful", feedbackData.wasHelpful);
  const headers = await commitSession(session);

  const clientJavaScriptAvailable = searchParams.get("js") === "true";
  if (clientJavaScriptAvailable) {
    return data({ success: true }, { headers });
  }

  return redirect(
    `${safeUrl}?wasHelpful=${feedbackData?.wasHelpful}#${USER_FEEDBACK_ID}`,
    { headers },
  );
};
