/* oxlint-disable no-console */
import { GlideClient, InfoOptions } from "@valkey/valkey-glide";
import { singleton } from "~/util/singleton.server";
import { config } from "../env/env.server";
import { logError } from "../logging";

export type ValkeyStatus = "ready" | "unavailable";

type ValkeyClientProps = {
  url: string;
};

const TLS_PROTOCOLS = new Set(["rediss:", "valkeys:"]);

/** Parses a redis-style uri: (redis|valkey)[s]://[[user]:password@]host[:port] */
export function parseValkeyUri(uri: string) {
  const { hostname, port, protocol, username, password } = new URL(uri);
  return {
    host: hostname,
    port: port ? Number(port) : 6379,
    useTLS: TLS_PROTOCOLS.has(protocol),
    ...(password && {
      credentials: {
        ...(username && { username: decodeURIComponent(username) }),
        password: decodeURIComponent(password),
      },
    }),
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
        // glide's default of 250ms (including reconnects) would turn short blips into failed user requests
        requestTimeout: 2000,
        // Self-signed certificates are accepted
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
    const match = /(?:valkey)_version:(\d+\.\d+\.\d+)/.exec(info);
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
  try {
    await withTimeout(
      getValkeyInstance().then((client) => client.ping()),
      timeoutMs,
    );
    return "ready";
  } catch {
    return "unavailable";
  }
}

export async function quitValkey(
  valkeyClient: Promise<GlideClient>,
  timeout: number,
): Promise<"closed" | "timeout"> {
  try {
    (await withTimeout(valkeyClient, timeout)).close();
    return "closed";
  } catch {
    return "timeout";
  }
}

/** Throws when VALKEY_URI is not set: the app cannot run without Valkey. */
export function getValkeyInstance() {
  const { VALKEY_URI } = config();
  if (!VALKEY_URI) throw new Error("VALKEY_URI is required");
  return singleton("valkeyClient", () =>
    createValkeyClient({ url: VALKEY_URI }),
  );
}
