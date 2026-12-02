/* oxlint-disable no-console */
import { GlideClient, InfoOptions } from "@valkey/valkey-glide";
import { singleton } from "~/util/singleton.server";
import { config } from "../env/env.server";
import { logError } from "../logging";

export type ValkeyStatus = "ready" | "unavailable" | "disabled";

type ValkeyClientProps = {
  url: string;
};

/** Parses a redis-style uri: redis[s]://[[user]:password@]host[:port][/db] */
export function parseValkeyUri(uri: string) {
  const { hostname, port, protocol, username, password, pathname } = new URL(
    uri,
  );
  const databaseIndex = pathname.slice(1);
  return {
    host: hostname,
    port: port ? Number(port) : 6379,
    useTLS: protocol === "rediss:",
    ...(password && {
      credentials: {
        ...(username && { username: decodeURIComponent(username) }),
        password: decodeURIComponent(password),
      },
    }),
    ...(databaseIndex && { databaseId: Number(databaseIndex) }),
  };
}

export function createValkeyClient({ url }: ValkeyClientProps) {
  // lazyConnect: creating the client never fails because Valkey is unreachable,
  // glide connects (and reconnects) on the first command instead.
  // Parsing inside the chain turns a malformed url into a rejection instead of a crash at boot.
  const valkeyClient = Promise.resolve()
    .then(() => parseValkeyUri(url))
    .then(({ host, port, ...connectionOptions }) =>
      GlideClient.createClient({
        addresses: [{ host, port }],
        ...connectionOptions,
        lazyConnect: true,
        // Same as redis: self-signed certificates are accepted
        advancedConfiguration: {
          tlsAdvancedConfiguration: { insecure: true },
        },
      }),
    );

  valkeyClient
    .then(async (client) => {
      console.log("Valkey client ready");
      await checkValkeyVersion(client);
    })
    .catch((error: unknown) => {
      logError({ message: "[*] Valkey", error });
    });

  return valkeyClient;
}

async function checkValkeyVersion(client: GlideClient) {
  try {
    const info = await client.info([InfoOptions.Server]);
    const match = /(?:valkey|redis)_version:(\d+\.\d+\.\d+)/.exec(info);
    if (match) {
      console.log("Valkey version:", match[1]);
    } else {
      console.log("Could not determine Valkey version");
    }
  } catch (err) {
    console.error("Error fetching Valkey version:", err);
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function getValkeyStatus(timeoutMs = 500): Promise<ValkeyStatus> {
  const valkeyClient = getValkeyInstance();
  if (!valkeyClient) return "disabled";
  try {
    await withTimeout(
      valkeyClient.then((client) => client.ping()),
      timeoutMs,
    );
    return "ready";
  } catch {
    return "unavailable";
  }
}

export async function quitValkey(
  valkeyClient: Promise<GlideClient> | null,
  timeout: number,
): Promise<"closed" | "timeout" | "disabled"> {
  if (!valkeyClient) return "disabled";
  try {
    (await withTimeout(valkeyClient, timeout)).close();
    return "closed";
  } catch {
    return "timeout";
  }
}

/** Returns null when VALKEY_URI is not set: Valkey is then disabled. */
export function getValkeyInstance() {
  const { VALKEY_URI } = config();
  if (!VALKEY_URI) return null;
  return singleton("valkeyClient", () =>
    createValkeyClient({ url: VALKEY_URI }),
  );
}
