import { type GlideClient, TimeUnit } from "@valkey/valkey-glide";
import { deriveCipherKey, pack, unpack } from "./encryption";
import { getRedisInstance } from "../database/redisClient";
import { getValkeyInstance } from "../database/valkeyClient";
import { logError } from "../logging";

type RedisData = Record<string, unknown>;

const logMirrorError = (error: unknown) =>
  logError({ message: "[*] Valkey mirror", error });

/**
 * Bridge while migrating to Valkey: Redis stays the source of truth,
 * writes are copied to Valkey best-effort (never awaited, errors only logged).
 */
function mirrorToValkey(operation: (client: GlideClient) => Promise<unknown>) {
  // Starting from a resolved promise turns synchronous throws (e.g. a malformed
  // VALKEY_URI) into rejections, so a single .catch covers every failure
  void Promise.resolve()
    .then(async () => {
      const client = await getValkeyInstance();
      if (client) await operation(client);
    })
    .catch(logMirrorError);
}

export function setDataForSession(
  uuid: string,
  data: RedisData,
  timeToLiveSeconds: number,
  vaultKey?: string,
) {
  const payload = pack(data, deriveCipherKey(uuid, vaultKey));
  const redisResult = getRedisInstance().set(
    uuid,
    payload,
    "EX",
    timeToLiveSeconds,
  );
  mirrorToValkey((valkey) =>
    valkey.set(uuid, payload, {
      expiry: { type: TimeUnit.Seconds, count: timeToLiveSeconds },
    }),
  );
  return redisResult;
}

export async function updateDataForSession(
  uuid: string,
  data: RedisData,
  timeToLiveSeconds: number,
  vaultKey?: string,
) {
  const currentData = await getDataForSession(uuid, vaultKey);
  return setDataForSession(
    uuid,
    { ...currentData, ...data },
    timeToLiveSeconds,
    vaultKey,
  );
}

export async function getDataForSession(uuid: string, vaultKey?: string) {
  const redisResponse = await getRedisInstance().getBuffer(uuid);
  if (!redisResponse) return null;
  return unpack(redisResponse, deriveCipherKey(uuid, vaultKey));
}

export function deleteSessionData(uuid: string) {
  const redisResult = getRedisInstance().del(uuid);
  mirrorToValkey((valkey) => valkey.del([uuid]));
  return redisResult;
}

export function getRedisStatus() {
  return getRedisInstance().status;
}
