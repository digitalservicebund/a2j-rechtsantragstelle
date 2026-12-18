import type { GlideClient } from "@valkey/valkey-glide";
import { valkeySendCommand } from "../rateLimit";

const makeClient = (customCommand: ReturnType<typeof vi.fn>) =>
  Promise.resolve({ customCommand } as unknown as GlideClient);

describe("valkeySendCommand", () => {
  it("forwards the command to customCommand", async () => {
    const customCommand = vi.fn().mockResolvedValue("sha");

    await expect(
      valkeySendCommand(makeClient(customCommand))("SCRIPT", "LOAD", "x"),
    ).resolves.toBe("sha");
    // no decoder option: rate-limit-redis needs a string reply from SCRIPT LOAD
    expect(customCommand).toHaveBeenCalledWith(["SCRIPT", "LOAD", "x"]);
  });

  it("propagates valkey errors", async () => {
    const error = new Error("down");
    const customCommand = vi.fn().mockRejectedValue(error);

    await expect(
      valkeySendCommand(makeClient(customCommand))("EVALSHA", "sha"),
    ).rejects.toBe(error);
  });
});
