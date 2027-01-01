import type { IDocument, ITextDraw } from "@satd/model";

import { beforeEach, describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { GILDED, SHOP } from "../../test/palettes.ts";
import { editCopies, knowPrefabs, makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { claimCopies } from "./claim.helper.ts";



const PREFAB = makePrefab();

describe("a copy in a document that somebody wrote", () => {
  const GOLDEN = { ...PREFAB, document: { ...PREFAB.document, palettes: [SHOP], textdraws: PREFAB.document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, ...GILDED } : textdraw) } };
  const write = (change: Partial<ITextDraw>): IDocument => {
    const document = editCopies(nest("a"), GOLDEN, 0);

    return { ...document, palettes: [SHOP], textdraws: document.textdraws.map(textdraw => textdraw.part === "label" ? { ...textdraw, ...change } : textdraw) };
  };
  const readOwn = (document: IDocument): ReadonlyArray<unknown> => claimCopies(document).textdraws.flatMap(({ own, part }) => own === undefined ? [] : [[part, own]]);

  beforeEach(() => {
    knowPrefabs(GOLDEN);
  });

  it("should have for its own what it says otherwise than the prefab", () => {
    expect(readOwn(write({ text: "Buy", color: 0xFF0000FF, named: undefined }))).toEqual([["label", ["text", "color"]]]);
    expect(readOwn(write({}))).toEqual([]);
  });

  it("should have nothing for its own that only goes by another id, or by the color a palette had then", () => {
    const bank = { palette: "bank", color: "gold" };

    expect(readOwn(write({ named: { color: bank } }))).toEqual([]);
    expect(readOwn(write({ color: 0xFFD700FF, named: { color: bank } }))).toEqual([]);
  });

  it("should say nothing of one that is as another version of the prefab, or is not meant", () => {
    const document = write({ text: "Buy" });

    expect(claimCopies(document, () => false).textdraws.some(({ own }) => own !== undefined)).toBe(false);
    knowPrefabs(revisePrefab(GOLDEN, "back", { color: 5 }));
    expect(claimCopies(document)).toBe(document);
  });
});
