import { describe, expect, it } from "vitest";

import { formatBytes, formatFiles } from "./format.helper.ts";



describe("what is said of the game's files", () => {
  describe("formatBytes", () => {
    it("should write megabytes with one decimal", () => {
      expect(formatBytes(4_605_184)).toBe("4.4 MB");
      expect(formatBytes(1024 * 1024)).toBe("1.0 MB");
    });

    it("should write whole kilobytes below a megabyte", () => {
      expect(formatBytes(524_584)).toBe("512 KB");
      expect(formatBytes(3576)).toBe("3 KB");
    });

    it("should write bytes below a kilobyte", () => {
      expect(formatBytes(512)).toBe("512 bytes");
      expect(formatBytes(1)).toBe("1 byte");
      expect(formatBytes(0)).toBe("0 bytes");
    });
  });

  describe("formatFiles", () => {
    it("should count the files", () => {
      expect(formatFiles(1)).toBe("1 file");
      expect(formatFiles(27)).toBe("27 files");
      expect(formatFiles(0)).toBe("0 files");
    });
  });
});
