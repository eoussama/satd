import { describe, expect, it } from "vitest";

import { ARCHIVE_ENTRY_SIZE, ARCHIVE_HEADER_SIZE, ARCHIVE_NAME_SIZE, ARCHIVE_SECTOR_SIZE, ARCHIVE_TAG } from "../../src/consts/archive.const.ts";



describe("the archive constants", () => {
  it("should hold the tag an archive of San Andreas starts with", () => {
    expect(ARCHIVE_TAG).toBe("VER2");
  });

  it("should give a header 8 bytes and an entry 32, of which 24 are its name", () => {
    expect(ARCHIVE_HEADER_SIZE).toBe(8);
    expect(ARCHIVE_ENTRY_SIZE).toBe(32);
    expect(ARCHIVE_NAME_SIZE).toBe(24);
  });

  it("should count the place and the length of a file in sectors of 2,048 bytes", () => {
    expect(ARCHIVE_SECTOR_SIZE).toBe(2048);
  });
});
