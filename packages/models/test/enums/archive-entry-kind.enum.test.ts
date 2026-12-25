import { describe, expect, it } from "vitest";

import { EArchiveEntryKind } from "../../src/enums/archive-entry-kind.enum.ts";



describe("the kinds of file of an archive", () => {
  it("should name each kind by the extension the game tells it by", () => {
    expect(EArchiveEntryKind).toEqual({
      MODEL: "dff",
      DICTIONARY: "txd",
      COLLISION: "col",
      PLACEMENT: "ipl",
      PATHS: "dat",
      ANIMATION: "ifp",
      RECORDING: "rrr",
      SCRIPT: "scm",
    });
  });

  it("should hold extensions of three letters, which is all the game looks at", () => {
    expect(Object.values(EArchiveEntryKind).every(kind => /^[a-z]{3}$/.test(kind))).toBe(true);
  });
});
