import { describe, expect, it } from "vitest";

import { EListedFileKind } from "../../src/enums/listed-file-kind.enum.ts";



describe("the kinds of file a list names", () => {
  it("should name each kind by the word its line starts with", () => {
    expect(EListedFileKind).toEqual({
      ARCHIVE: "IMG",
      DEFINITIONS: "IDE",
      DICTIONARY: "TEXDICTION",
      COLLISION: "COLFILE",
      MODEL: "MODELFILE",
      CLUMP: "HIERFILE",
      PLACEMENT: "IPL",
    });
  });

  it("should hold no word that another starts with, so that the order the game tries them in decides nothing", () => {
    const words = Object.values(EListedFileKind);

    expect(words.filter(word => words.some(other => other !== word && other.startsWith(word)))).toEqual([]);
  });
});
