import type * as Glide from "@valkey/valkey-glide";
import { GlideClient } from "@valkey/valkey-glide";
import { config } from "~/services/env/env.server";
import { logError } from "~/services/logging";
import {
  getValkeyInstance,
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

beforeEach(() => {
  vi.clearAllMocks();
  delete (globalThis as any).__singletons?.valkeyClient;
  mockConfig("rediss://localhost:6381");
});

describe("valkeyClient", () => {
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

    it("enables TLS for valkeys://", () => {
      expect(parseValkeyUri("valkeys://host:6380")).toEqual({
        host: "host",
        port: 6380,
        useTLS: true,
      });
    });

    it("disables TLS for valkey://", () => {
      expect(parseValkeyUri("valkey://host")).toEqual({
        host: "host",
        port: 6379,
        useTLS: false,
      });
    });

    it("parses url-encoded credentials", () => {
      expect(parseValkeyUri("rediss://user:p%40ss@host:6390")).toEqual({
        host: "host",
        port: 6390,
        useTLS: true,
        credentials: { username: "user", password: "p@ss" },
      });
    });

    it("parses a password without username", () => {
      expect(parseValkeyUri("rediss://:secret@host")).toEqual({
        host: "host",
        port: 6379,
        useTLS: true,
        credentials: { password: "secret" },
      });
    });
  });

  describe("getValkeyInstance", () => {
    it("throws when VALKEY_URI is empty", () => {
      mockConfig("");
      expect(() => getValkeyInstance()).toThrow("VALKEY_URI is required");
      expect(createClient).not.toHaveBeenCalled();
    });

    it("passes credentials from VALKEY_URI to the client", async () => {
      mockConfig("rediss://user:secret@localhost:6381");
      createClient.mockResolvedValue(
        makeFakeClient() as unknown as GlideClient,
      );

      await getValkeyInstance();
      expect(createClient).toHaveBeenCalledWith(
        expect.objectContaining({
          credentials: { username: "user", password: "secret" },
        }),
      );
    });

    it("does not throw on a malformed VALKEY_URI", async () => {
      mockConfig("not a uri");

      const instance = getValkeyInstance();
      await expect(instance).rejects.toThrow("Invalid URL");
      expect(createClient).not.toHaveBeenCalled();
      expect(logError).toHaveBeenCalledWith({
        message: "[*] Valkey",
        error: expect.any(TypeError),
      });
    });

    it("creates a lazy client with TLS and insecure cert verification", async () => {
      const fakeClient = makeFakeClient();
      createClient.mockResolvedValue(fakeClient as unknown as GlideClient);

      await expect(getValkeyInstance()).resolves.toBe(fakeClient);
      expect(createClient).toHaveBeenCalledWith(
        expect.objectContaining({
          addresses: [{ host: "localhost", port: 6381 }],
          useTLS: true,
          lazyConnect: true,
          advancedConfiguration: {
            tlsAdvancedConfiguration: { insecure: true },
          },
        }),
      );
    });

    it("allows commands 2s instead of glide's 250ms default, so a reconnect does not fail user requests", async () => {
      createClient.mockResolvedValue(
        makeFakeClient() as unknown as GlideClient,
      );
      await getValkeyInstance();
      expect(createClient).toHaveBeenCalledWith(
        expect.objectContaining({ requestTimeout: 2000 }),
      );
    });

    it("reuses the same client across calls", async () => {
      createClient.mockResolvedValue(
        makeFakeClient() as unknown as GlideClient,
      );
      await getValkeyInstance();
      await getValkeyInstance();
      expect(createClient).toHaveBeenCalledTimes(1);
    });

    it("logs a failed client creation", async () => {
      createClient.mockRejectedValue(new Error("invalid config"));

      await expect(getValkeyInstance()).rejects.toThrow("invalid config");
      expect(logError).toHaveBeenCalledWith({
        message: "[*] Valkey",
        error: expect.any(Error),
      });
    });
  });

  describe("getValkeyStatus", () => {
    it("returns unavailable when VALKEY_URI is empty", async () => {
      mockConfig("");
      expect(await getValkeyStatus()).toBe("unavailable");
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
    it("closes the client", async () => {
      const fakeClient = makeFakeClient();
      expect(
        await quitValkey(
          Promise.resolve(fakeClient as unknown as GlideClient),
          100,
        ),
      ).toBe("closed");
      expect(fakeClient.close).toHaveBeenCalledTimes(1);
    });

    it("returns timeout when the client is never created", async () => {
      expect(await quitValkey(new Promise(() => {}), 10)).toBe("timeout");
    });
  });
});
