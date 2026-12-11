import { TimeUnit } from "@valkey/valkey-glide";
import { getRedisInstance } from "~/services/database/redisClient";
import { getValkeyInstance } from "~/services/database/valkeyClient";
import { logError } from "~/services/logging";
import { pack } from "../encryption";
import {
  deleteSessionData,
  getDataForSession,
  setDataForSession,
} from "../storage";

vi.mock("~/services/database/redisClient", () => ({
  getRedisInstance: vi.fn(),
}));
vi.mock("~/services/database/valkeyClient", () => ({
  getValkeyInstance: vi.fn(),
}));
vi.mock("~/services/logging", () => ({ logError: vi.fn() }));
vi.mock("../encryption", () => ({
  deriveCipherKey: vi.fn(() => "key"),
  pack: vi.fn(() => Buffer.from([0, 1, 2, 255])),
  unpack: vi.fn(() => ({ a: 1 })),
}));

const redis = {
  set: vi.fn().mockResolvedValue("OK"),
  getBuffer: vi.fn().mockResolvedValue(Buffer.from([1])),
  del: vi.fn().mockResolvedValue(1),
};
const valkey = {
  set: vi.fn().mockResolvedValue("OK"),
  del: vi.fn().mockResolvedValue(1),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getRedisInstance).mockReturnValue(redis as any);
  vi.mocked(getValkeyInstance).mockReturnValue(Promise.resolve(valkey as any));
});

describe("storage", () => {
  it("mirrors set with same payload and ttl", async () => {
    await expect(setDataForSession("uuid", { a: 1 }, 60)).resolves.toBe("OK");

    const payload = vi.mocked(pack).mock.results[0].value;
    expect(redis.set).toHaveBeenCalledWith("uuid", payload, "EX", 60);
    await vi.waitFor(() =>
      expect(valkey.set).toHaveBeenCalledWith("uuid", payload, {
        expiry: { type: TimeUnit.Seconds, count: 60 },
      }),
    );
    expect(valkey.set.mock.calls[0][1]).toBe(payload);
  });

  it("mirrors delete", async () => {
    await expect(deleteSessionData("uuid")).resolves.toBe(1);
    expect(redis.del).toHaveBeenCalledWith("uuid");
    await vi.waitFor(() => expect(valkey.del).toHaveBeenCalledWith(["uuid"]));
  });

  it("does not wait for valkey", async () => {
    vi.mocked(getValkeyInstance).mockReturnValue(new Promise(() => {}));
    await expect(setDataForSession("uuid", { a: 1 }, 60)).resolves.toBe("OK");
    await expect(deleteSessionData("uuid")).resolves.toBe(1);
  });

  it("logs and swallows valkey rejection", async () => {
    valkey.set.mockRejectedValueOnce(new Error("valkey down"));
    await expect(setDataForSession("uuid", { a: 1 }, 60)).resolves.toBe("OK");
    await vi.waitFor(() =>
      expect(logError).toHaveBeenCalledWith({
        message: "[*] Valkey mirror",
        error: expect.any(Error),
      }),
    );
  });

  it("swallows synchronous valkey errors", async () => {
    vi.mocked(getValkeyInstance).mockImplementation(() => {
      throw new Error("boom");
    });
    await expect(setDataForSession("uuid", { a: 1 }, 60)).resolves.toBe("OK");
    await expect(deleteSessionData("uuid")).resolves.toBe(1);
    await vi.waitFor(() => expect(logError).toHaveBeenCalledTimes(2));
  });

  it("skips valkey when disabled", async () => {
    vi.mocked(getValkeyInstance).mockReturnValue(null);
    await setDataForSession("uuid", { a: 1 }, 60);
    await deleteSessionData("uuid");
    expect(valkey.set).not.toHaveBeenCalled();
    expect(valkey.del).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it("getDataForSession reads redis only", async () => {
    await expect(getDataForSession("uuid")).resolves.toEqual({ a: 1 });
    expect(redis.getBuffer).toHaveBeenCalledWith("uuid");
    expect(getValkeyInstance).not.toHaveBeenCalled();
  });
});
