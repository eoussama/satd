import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import { encodePng, readPicture } from "../../src/index.ts";
import { GIF, JPEG, WEBP } from "../fixtures/files.ts";



describe("readPicture", () => {
  it("should read a PNG and a JPEG by what they hold", async () => {
    const { height, pixels, width } = await readPicture(Uint8Array.from(Buffer.from(JPEG, "base64")));

    expect([width, height]).toEqual([16, 8]);
    expect(Math.abs((pixels[0] ?? 0) - 200)).toBeLessThan(6);
    expect(pixels[3]).toBe(255);
    expect(await readPicture(await encodePng(1, 1, Uint8Array.of(1, 2, 3, 4)))).toEqual({ width: 1, height: 1, pixels: Uint8Array.of(1, 2, 3, 4) });
  });

  it("should say what another kind of file is, and what to do about it", async () => {
    await expect(readPicture(Uint8Array.from(Buffer.from(GIF, "base64")))).rejects.toThrow("It is a GIF. Save it as a PNG or a JPEG.");
    await expect(readPicture(Uint8Array.from(Buffer.from(WEBP, "base64")))).rejects.toThrow("It is a WebP.");
    await expect(readPicture(new TextEncoder().encode("hello"))).rejects.toThrow("It is a file of another kind.");
    await expect(readPicture(Uint8Array.from(Buffer.from(JPEG, "base64")).slice(0, 60))).rejects.toThrow("The JPEG is damaged.");
  });
});
