import axios from "axios";
import { getValkeyStatus } from "~/services/database/valkeyClient";
import { config } from "~/services/env/env.server";
import { logError } from "~/services/logging";
import { getRedisStatus } from "~/services/session.server/storage";

export const loader = async (): Promise<Response> => {
  try {
    if (getRedisStatus() !== "ready") {
      logError({ error: "Redis connection not ready" });
      return new Response("ERROR: Redis connection not ready", { status: 503 });
    }

    // Valkey is only a bridge for now: report its state, never fail the health check
    // TODO: After migration, add the response error here
    const valkeyStatus = await getValkeyStatus();
    if (valkeyStatus === "unavailable") {
      logError({ error: "Valkey connection not ready" });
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
