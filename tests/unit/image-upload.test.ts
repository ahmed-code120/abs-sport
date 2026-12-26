import { describe, expect, it } from "vitest";
import { validateImageFile } from "@/lib/image-upload";

describe("validateImageFile", () => {
  it("accepts bytes matching the declared image type", async () => {
    const file = new File(
      [Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
      "renamed.png",
      { type: "image/png" },
    );

    await expect(
      validateImageFile(file, ["image/png"], 1024),
    ).resolves.toEqual({ mimeType: "image/png", extension: "png" });
  });

  it("rejects a non-image renamed with an allowed extension and MIME type", async () => {
    const file = new File(["not an image"], "image.png", {
      type: "image/png",
    });

    await expect(
      validateImageFile(file, ["image/png"], 1024),
    ).resolves.toBeNull();
  });

  it("rejects unsupported and oversized files", async () => {
    const unsupported = new File(["image data"], "image.gif", {
      type: "image/gif",
    });
    const oversized = new File(
      [Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
      "image.png",
      { type: "image/png" },
    );

    await expect(
      validateImageFile(unsupported, ["image/png"], 1024),
    ).resolves.toBeNull();
    await expect(
      validateImageFile(oversized, ["image/png"], 4),
    ).resolves.toBeNull();
  });
});
