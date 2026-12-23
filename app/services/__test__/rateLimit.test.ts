import type { GlideClient } from "@valkey/valkey-glide";
import type { NextFunction, Request, Response } from "express";
import { createRateLimitRequestHandler } from "../rateLimit";

const makeClient = (customCommand: ReturnType<typeof vi.fn>) =>
  Promise.resolve({ customCommand } as unknown as GlideClient);

const mockCustomCommand = (runScript: () => Promise<unknown>) =>
  vi.fn(([command]: string[]) =>
    command === "SCRIPT" ? Promise.resolve("sha") : runScript(),
  );

const runRequest = async (customCommand: ReturnType<typeof vi.fn>) => {
  const handler = createRateLimitRequestHandler(makeClient(customCommand));
  const request = {
    ip: "127.0.0.1",
    app: { get: vi.fn() },
  } as unknown as Request;
  const response = {
    headersSent: false,
    setHeader: vi.fn(),
    append: vi.fn(),
    status: vi.fn().mockReturnThis(),
    send: vi.fn(),
  } as unknown as Response;
  const next = vi.fn() as NextFunction;
  await handler(request, response, next);
  return { response, next };
};

describe("createRateLimitRequestHandler", () => {
  it("loads the rate limit scripts on valkey as strings", async () => {
    const customCommand = mockCustomCommand(() => Promise.resolve([1, 2000]));

    createRateLimitRequestHandler(makeClient(customCommand));

    // no decoder option: rate-limit-redis needs a string reply from SCRIPT LOAD
    await vi.waitFor(() =>
      expect(customCommand).toHaveBeenCalledWith([
        "SCRIPT",
        "LOAD",
        expect.any(String),
      ]),
    );
  });

  it("counts requests on valkey and lets them through below the limit", async () => {
    const customCommand = mockCustomCommand(() => Promise.resolve([1, 2000]));

    const { next } = await runRequest(customCommand);

    expect(customCommand).toHaveBeenCalledWith([
      "EVALSHA",
      "sha",
      "1",
      "rl:127.0.0.1",
      "2000",
    ]);
    expect(next).toHaveBeenCalledWith();
  });

  it("blocks requests above the limit", async () => {
    const customCommand = mockCustomCommand(() => Promise.resolve([3, 2000]));

    const { response, next } = await runRequest(customCommand);

    expect(response.status).toHaveBeenCalledWith(429);
    expect(next).not.toHaveBeenCalled();
  });

  it("propagates valkey errors", async () => {
    const error = new Error("down");
    const customCommand = mockCustomCommand(() => Promise.reject(error));

    const { next } = await runRequest(customCommand);

    expect(next).toHaveBeenCalledWith(error);
  });
});
