import { Decoder, TimeUnit } from "@valkey/valkey-glide";
import { getValkeyInstance } from "~/services/database/valkeyClient";
import { pack, unpack } from "../encryption";
import {
  deleteSessionData,
  getDataForSession,
  setDataForSession,
} from "../storage";

vi.mock("~/services/database/valkeyClient", () => ({
  getValkeyInstance: vi.fn(),
}));
vi.mock("../encryption", () => ({
  deriveCipherKey: vi.fn(() => "key"),
  pack: vi.fn(() => Buffer.from([0, 1, 2, 255])),
  unpack: vi.fn(() => ({ a: 1 })),
}));

const valkey = {
  set: vi.fn(),
  get: vi.fn(),
  del: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  valkey.set.mockResolvedValue("OK");
  valkey.get.mockResolvedValue(Buffer.from([0, 1, 2, 255]));
  valkey.del.mockResolvedValue(1);
  vi.mocked(getValkeyInstance).mockReturnValue(Promise.resolve(valkey as any));
});

describe("storage", () => {
  it("writes to valkey with ttl", async () => {
    await expect(setDataForSession("uuid", { a: 1 }, 60)).resolves.toBe("OK");

    const payload = vi.mocked(pack).mock.results[0].value;
    expect(valkey.set).toHaveBeenCalledWith("uuid", payload, {
      expiry: { type: TimeUnit.Seconds, count: 60 },
    });
  });

  it("reads as bytes and unpacks", async () => {
    const stored = Buffer.from([0, 1, 2, 255]);
    valkey.get.mockResolvedValueOnce(stored);

    await expect(getDataForSession("uuid")).resolves.toEqual({ a: 1 });
    expect(valkey.get).toHaveBeenCalledWith("uuid", {
      decoder: Decoder.Bytes,
    });
    expect(vi.mocked(unpack).mock.calls[0][0]).toBe(stored);
  });

  it("returns null for a missing key", async () => {
    valkey.get.mockResolvedValueOnce(null);

    await expect(getDataForSession("uuid")).resolves.toBeNull();
    expect(unpack).not.toHaveBeenCalled();
  });

  it("deletes from valkey", async () => {
    await expect(deleteSessionData("uuid")).resolves.toBe(1);
    expect(valkey.del).toHaveBeenCalledWith(["uuid"]);
  });

  it("rejects when valkey set fails", async () => {
    valkey.set.mockRejectedValueOnce(new Error("down"));
    await expect(setDataForSession("uuid", { a: 1 }, 60)).rejects.toThrow(
      "down",
    );
  });

  it("rejects when valkey get fails", async () => {
    valkey.get.mockRejectedValueOnce(new Error("down"));
    await expect(getDataForSession("uuid")).rejects.toThrow("down");
  });

  it("rejects when the client cannot be created", async () => {
    vi.mocked(getValkeyInstance).mockImplementation(() =>
      Promise.reject(new Error("down")),
    );
    await expect(setDataForSession("uuid", { a: 1 }, 60)).rejects.toThrow(
      "down",
    );
    await expect(getDataForSession("uuid")).rejects.toThrow("down");
    await expect(deleteSessionData("uuid")).rejects.toThrow("down");
  });
});
