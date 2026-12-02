/* oxlint-disable no-console */
import { GlideClient, InfoOptions } from "@valkey/valkey-glide";
import { singleton } from "~/util/singleton.server";
import { config } from "../../env/env.server";
import { logError } from "../../logging";

const SINGLETON_KEY = "valkeyClient";

export type ValkeyStatus = "ready" | "unavailable" | "disabled";

export function parseValkeyUri(uri: string) {
  const { hostname, port, protocol } = new URL(uri);
  return {
    host: hostname,
    port: port ? Number(port) : 6379,
    useTLS: protocol === "rediss:",
  };
}

async function createValkeyClient(uri: string) {
  const { host, port, useTLS } = parseValkeyUri(uri);
  const client = await GlideClient.createClient({
    addresses: [{ host, port }],
    useTLS,
    // Same as redis: self-signed certificates are accepted
    advancedConfiguration: { tlsAdvancedConfiguration: { insecure: true } },
  });
  console.log("Valkey client ready");
  void logValkeyVersion(client);
  return client;
}

async function logValkeyVersion(client: GlideClient) {
  try {
    const info = await client.info([InfoOptions.Server]);
    const match = /(?:valkey|redis)_version:(\d+\.\d+\.\d+)/.exec(info);
    console.log("Valkey version:", match ? match[1] : "unknown");
  } catch (error) {
    console.error("Error fetching Valkey version:", error);
  }
}

function forgetValkeyClient() {
  const singletons = (globalThis as any).__singletons;
  if (singletons) delete singletons[SINGLETON_KEY];
}

/**
 * Returns the (connecting or connected) Valkey client, or null when VALKEY_URI is not set.
 * A failed connect is logged and forgotten, so the next call retries.
 */
export function getValkeyClient(): Promise<GlideClient> | null {
  const { VALKEY_URI } = config();
  if (!VALKEY_URI) return null;

  return singleton(SINGLETON_KEY, () =>
    createValkeyClient(VALKEY_URI).catch((error: unknown) => {
      logError({ message: "[*] Valkey", error });
      forgetValkeyClient();
      throw error;
    }),
  );
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function getValkeyStatus(timeoutMs = 500): Promise<ValkeyStatus> {
  const client = getValkeyClient();
  if (!client) return "disabled";
  try {
    await withTimeout(
      client.then((c) => c.ping()),
      timeoutMs,
    );
    return "ready";
  } catch {
    return "unavailable";
  }
}

export async function quitValkey(
  timeoutMs: number,
): Promise<"closed" | "timeout" | "disabled"> {
  // Only close an existing client, never open a new connection on shutdown
  const client: Promise<GlideClient> | undefined = (globalThis as any)
    .__singletons?.[SINGLETON_KEY];
  if (!client) return "disabled";
  try {
    (await withTimeout(client, timeoutMs)).close();
    forgetValkeyClient();
    return "closed";
  } catch {
    return "timeout";
  }
}
