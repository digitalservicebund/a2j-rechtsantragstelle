import type * as Glide from "@valkey/valkey-glide";
import { GlideClient } from "@valkey/valkey-glide";
import { config } from "~/services/env/env.server";
import { logError } from "~/services/logging";
import {
  getValkeyClient,
  getValkeyStatus,
  parseValkeyUri,
  quitValkey,
} from "../valkeyClient";

vi.mock("@valkey/valkey-glide", async (importActual) => {
  const actual = await importActual<typeof Glide>();
  return { ...actual, GlideClient: { createClient: vi.fn() } };
});

vi.mock("~/services/env/env.server", () => ({
  config: vi.fn(() => ({ VALKEY_URI: "rediss://localhost:6381" })),
}));

vi.mock("~/services/logging", () => ({ logError: vi.fn() }));

const createClient = vi.mocked(GlideClient.createClient);

const makeFakeClient = () => ({
  ping: vi.fn().mockResolvedValue("PONG"),
  info: vi.fn().mockResolvedValue("valkey_version:8.1.0\r\n"),
  close: vi.fn(),
});

const mockConfig = (VALKEY_URI: string) =>
  vi
    .mocked(config)
    .mockReturnValue({ VALKEY_URI } as ReturnType<typeof config>);

describe("valkeyClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete (globalThis as any).__singletons?.valkeyClient;
    mockConfig("rediss://localhost:6381");
  });

  describe("parseValkeyUri", () => {
    it("parses a TLS uri with port", () => {
      expect(parseValkeyUri("rediss://localhost:6381")).toEqual({
        host: "localhost",
        port: 6381,
        useTLS: true,
      });
    });

    it("defaults to port 6379 and no TLS for redis://", () => {
      expect(parseValkeyUri("redis://h")).toEqual({
        host: "h",
        port: 6379,
        useTLS: false,
      });
    });
  });

  describe("getValkeyClient", () => {
    it("returns null when VALKEY_URI is empty", () => {
      mockConfig("");
      expect(getValkeyClient()).toBeNull();
      expect(createClient).not.toHaveBeenCalled();
    });

    it("creates the client with TLS and insecure cert verification", async () => {
      const fakeClient = makeFakeClient();
      createClient.mockResolvedValue(fakeClient as unknown as GlideClient);

      await expect(getValkeyClient()).resolves.toBe(fakeClient);
      expect(createClient).toHaveBeenCalledWith(
        expect.objectContaining({
          addresses: [{ host: "localhost", port: 6381 }],
          useTLS: true,
          advancedConfiguration: {
            tlsAdvancedConfiguration: { insecure: true },
          },
        }),
      );
    });

    it("reuses the same client across calls", async () => {
      createClient.mockResolvedValue(
        makeFakeClient() as unknown as GlideClient,
      );
      await getValkeyClient();
      await getValkeyClient();
      expect(createClient).toHaveBeenCalledTimes(1);
    });

    it("retries after a failed connect", async () => {
      const fakeClient = makeFakeClient();
      createClient
        .mockRejectedValueOnce(new Error("connection refused"))
        .mockResolvedValueOnce(fakeClient as unknown as GlideClient);

      await expect(getValkeyClient()).rejects.toThrow("connection refused");
      await expect(getValkeyClient()).resolves.toBe(fakeClient);
      expect(createClient).toHaveBeenCalledTimes(2);
      expect(logError).toHaveBeenCalledTimes(1);
    });
  });

  describe("getValkeyStatus", () => {
    it("returns disabled when VALKEY_URI is empty", async () => {
      mockConfig("");
      expect(await getValkeyStatus()).toBe("disabled");
    });

    it("returns ready when ping resolves", async () => {
      createClient.mockResolvedValue(
        makeFakeClient() as unknown as GlideClient,
      );
      expect(await getValkeyStatus()).toBe("ready");
    });

    it("returns unavailable when ping rejects", async () => {
      const fakeClient = makeFakeClient();
      fakeClient.ping.mockRejectedValue(new Error("down"));
      createClient.mockResolvedValue(fakeClient as unknown as GlideClient);
      expect(await getValkeyStatus()).toBe("unavailable");
    });

    it("returns unavailable when connecting fails", async () => {
      createClient.mockRejectedValue(new Error("connection refused"));
      expect(await getValkeyStatus()).toBe("unavailable");
    });

    it("returns unavailable on timeout", async () => {
      const fakeClient = makeFakeClient();
      fakeClient.ping.mockReturnValue(new Promise(() => {}));
      createClient.mockResolvedValue(fakeClient as unknown as GlideClient);
      expect(await getValkeyStatus(10)).toBe("unavailable");
    });
  });

  describe("quitValkey", () => {
    it("returns disabled when there is no client", async () => {
      mockConfig("");
      expect(await quitValkey(100)).toBe("disabled");
    });

    it("does not open a connection when none exists yet", async () => {
      expect(await quitValkey(100)).toBe("disabled");
      expect(createClient).not.toHaveBeenCalled();
    });

    it("closes the client", async () => {
      const fakeClient = makeFakeClient();
      createClient.mockResolvedValue(fakeClient as unknown as GlideClient);
      await getValkeyClient();
      expect(await quitValkey(100)).toBe("closed");
      expect(fakeClient.close).toHaveBeenCalledTimes(1);
    });

    it("returns timeout when the client never connects", async () => {
      createClient.mockReturnValue(new Promise(() => {}));
      void getValkeyClient();
      expect(await quitValkey(10)).toBe("timeout");
    });
  });
});
