import axios from "axios";
import { getValkeyStatus } from "~/services/database/valkeyClient";
import { config } from "~/services/env/env.server";
import { logError } from "~/services/logging";

export const loader = async (): Promise<Response> => {
  try {
    if ((await getValkeyStatus()) !== "ready") {
      logError({ error: "Valkey connection not ready" });
      return new Response("ERROR: Valkey connection not ready", {
        status: 503,
      });
    }

    if (config().CMS === "STRAPI") {
      await axios.get(`${config().STRAPI_HOST}/_health`, {
        validateStatus: (status) => status < 300,
        headers: { Authorization: "Bearer " + config().STRAPI_ACCESS_KEY },
      });
    }

    return new Response("I'm fine, thanks for asking :)");
  } catch (error: unknown) {
    logError({ message: "healthcheck ❌", error });
    return new Response("ERROR", { status: 503 });
  }
};
