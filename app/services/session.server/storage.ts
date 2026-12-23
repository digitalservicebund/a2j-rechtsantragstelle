import { Decoder, TimeUnit } from "@valkey/valkey-glide";
import { deriveCipherKey, pack, unpack } from "./encryption";
import { getValkeyInstance } from "../database/valkeyClient";

type SessionData = Record<string, unknown>;

export async function setDataForSession(
  uuid: string,
  data: SessionData,
  timeToLiveSeconds: number,
  vaultKey?: string,
) {
  const payload = pack(data, deriveCipherKey(uuid, vaultKey));
  const client = await getValkeyInstance();
  return client.set(uuid, payload, {
    expiry: { type: TimeUnit.Seconds, count: timeToLiveSeconds },
  });
}

export async function updateDataForSession(
  uuid: string,
  data: SessionData,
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
  const client = await getValkeyInstance();
  // Bytes decoder: payloads are binary, a string decode would corrupt them
  const response = await client.get(uuid, { decoder: Decoder.Bytes });
  if (!response) return null;
  return unpack(response as Buffer, deriveCipherKey(uuid, vaultKey));
}

export async function deleteSessionData(uuid: string) {
  const client = await getValkeyInstance();
  return client.del([uuid]);
}
