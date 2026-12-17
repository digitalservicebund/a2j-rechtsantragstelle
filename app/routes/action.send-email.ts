import { parseFormData } from "@rvf/react-router";
import { data, redirect, type ActionFunctionArgs } from "react-router";
import {
  emailCaptureConsentName,
  emailCaptureSchema,
  invalidEmailError,
} from "~/components/content/emailCapture/emailCaptureHelpers";
import { flowIdFromPathname } from "~/domains/flowIds";
import { logWarning } from "~/services/logging";
import { validatedSession } from "~/services/security/csrf/validatedSession.server";
import { getSafeRedirectPath } from "~/services/security/getSafeRedirectPath";
import { getSessionManager } from "~/services/session.server";
import { filterFormData } from "~/util/filterFormData";

export const loader = () => redirect("/");

const formbricksEnvironmentId = "cmk3q91md00djnt0156ia0jd9";
const formbricksSurveyId = "cmk3qb3xs00dunt01vlkqz96w";

export const action = async ({ request }: ActionFunctionArgs) => {
  const resultValidatedSession = await validatedSession(request);
  if (resultValidatedSession.isErr) {
    logWarning(resultValidatedSession.error);
    throw new Response(null, { status: 403 });
  }

  const formData = await request.formData();
  const safeUrl = getSafeRedirectPath(
    formData.get("_url") as string | null,
    request,
  );
  if (!safeUrl) return data({ success: false }, { status: 400 });

  const relevantFormData = filterFormData(formData);
  const validationResult = await parseFormData(
    relevantFormData,
    emailCaptureSchema,
  );

  if (validationResult.error) {
    return redirect(`${safeUrl}?${invalidEmailError.code}`);
  }

  const response = await fetch(
    `https://surveys.digitalservice.dev/api/v1/client/${formbricksEnvironmentId}/responses`,
    {
      method: "post",
      body: JSON.stringify({
        surveyId: formbricksSurveyId,
        finished: true,
        data: {
          email: validationResult.data.email,
        },
      }),
    },
  );
  if (!response.ok) {
    return redirect(`${safeUrl}?error`);
  }
  const { getSession, commitSession } = getSessionManager(
    flowIdFromPathname(safeUrl) ?? "main",
  );
  const session = await getSession(request.headers.get("Cookie"));
  session.set(emailCaptureConsentName, true);
  return redirect(`${safeUrl}?success`, {
    headers: await commitSession(session),
  });
};
