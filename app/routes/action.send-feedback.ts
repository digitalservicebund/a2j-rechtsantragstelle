import { parseFormData, validationError } from "@rvf/react-router";
import type { ActionFunctionArgs } from "react-router";
import { data, redirect } from "react-router";
import { USER_FEEDBACK_ID } from "~/components/content/userFeedback";
import { feedbackSchema } from "~/components/content/userFeedback/FeedbackFormBox";
import { userRatingFieldname } from "~/components/content/userFeedback/RatingBox";
import { flowIdFromPathname } from "~/domains/flowIds";
import { sendCustomAnalyticsEvent } from "~/services/analytics/customEvent";
import { updateBannerState } from "~/services/feedback/updateBannerState";
import { logWarning } from "~/services/logging";
import { getSafeRedirectPath } from "~/services/security/getSafeRedirectPath";
import { validatedSession } from "~/services/security/csrf/validatedSession.server";
import { getSessionManager } from "~/services/session.server";

export const loader = () => redirect("/");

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
  const result = await parseFormData(formData, feedbackSchema);
  if (result.error) {
    return validationError(result.error, result.submittedData);
  }

  const { getSession, commitSession } = getSessionManager("main");
  const session = await getSession(request.headers.get("Cookie"));
  const userRatingsWasHelpful =
    (session.get(userRatingFieldname) as Record<string, boolean>) ?? {};

  updateBannerState(session, "feedbackGiven", safeUrl);

  if (result.data?.feedback && result.data.feedback !== "") {
    sendCustomAnalyticsEvent({
      eventName: "feedback given",
      request,
      properties: {
        wasHelpful: userRatingsWasHelpful[safeUrl],
        feedback: result.data.feedback,
        url: safeUrl,
        flowId: flowIdFromPathname(safeUrl) ?? "",
      },
      url,
    });
  }

  const clientJavaScriptAvailable = searchParams.get("js") === "true";

  const userFeedbackPath = clientJavaScriptAvailable
    ? safeUrl
    : `${safeUrl}#${USER_FEEDBACK_ID}`;
  return redirect(userFeedbackPath, { headers: await commitSession(session) });
};
