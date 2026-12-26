import { describe, expect, it } from "vitest";

import { decodeText, readText } from "./decode.helper.ts";



describe("the text of a file", () => {
  it("should be read as UTF-8 when all of the file is valid UTF-8", () => {
    expect(decodeText(new TextEncoder().encode("\"® é\""))).toBe("\"® é\"");
  });

  it("should be read as Windows-1252 otherwise, where each letter is a byte of its own", () => {
    expect(decodeText(Uint8Array.from([34, 174, 128, 34]))).toBe("\"®€\"");
  });

  it("should be read as UTF-16 when the file starts with the mark of it, and be without any mark", async () => {
    expect(await readText(new Blob([Uint8Array.from([0xFF, 0xFE, 0x61, 0, 0xE9, 0])]))).toBe("aé");
    expect(await readText(new Blob([Uint8Array.from([0xFE, 0xFF, 0, 0x61, 0, 0xE9])]))).toBe("aé");
    expect(await readText(new Blob([Uint8Array.from([0xEF, 0xBB, 0xBF, 0x61, 0xC3, 0xA9])]))).toBe("aé");
    expect(await readText(new Blob([Uint8Array.from([0x61, 0xE9])]))).toBe("aé");
  });
});
