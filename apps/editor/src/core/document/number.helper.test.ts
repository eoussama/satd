import type { ITextDraw } from "@satd/model";

import { createTextDraw, EPieceKind } from "@satd/model";
import { createPiece } from "@satd/piece";
import { createCopyContent } from "@satd/prefab";

import { describe, expect, it } from "vitest";
import { nest } from "../../test/groups.ts";
import { makePrefab } from "../../test/prefabs.ts";
import { insertTextDraws } from "./document.helper.ts";
import { keepNumbers } from "./number.helper.ts";



const DOCUMENT = nest("a", "b");

/**
 * @description
 * Give the second TextDraw of the document something else
 *
 * @param change - What is other about it
 * @returns The document after that, and what comes of it
 */
function give(change: Partial<ITextDraw>): readonly [after: unknown, kept: unknown] {
  const after = { ...DOCUMENT, textdraws: DOCUMENT.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, ...change } : textdraw) };

  return [after, keepNumbers(DOCUMENT, after)];
}

describe("the numbers of a document", () => {
  it.each<Partial<ITextDraw>>([
    { position: { x: Number.NaN, y: 0 } },
    { position: { x: 0, y: -Infinity } },
    { letterSize: { x: Infinity, y: 1 } },
    { textSize: { x: 1, y: Number.NaN } },
    { preview: { ...createTextDraw({ id: "p", name: "p" }).preview, zoom: Infinity } },
    { preview: { ...createTextDraw({ id: "p", name: "p" }).preview, rotation: { x: 0, y: Number.NaN, z: 0 } } },
  ])("should leave it as it was where one is none a file can hold (%o)", (change) => {
    expect(give(change)[1]).toBe(DOCUMENT);
  });

  it("should be as they were given everywhere else, as far out as they are", () => {
    const [after, kept] = give({ position: { x: 3.4e38, y: -3.4e38 } });

    expect(kept).toBe(after);
    expect(keepNumbers(nest("a"), DOCUMENT)).toBe(DOCUMENT);
  });

  it("should be looked at where a copy of a prefab says where it stands and how large it is", () => {
    const { groups, textdraws } = createCopyContent(makePrefab());
    const [after] = insertTextDraws(DOCUMENT, textdraws, groups);
    const odd = (copy: object): typeof after => ({ ...after, groups: after.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, ...copy } }) });

    expect(keepNumbers(DOCUMENT, after)).toBe(after);
    expect(keepNumbers(after, odd({ place: { x: Number.NaN, y: 0 } }))).toBe(after);
    expect(keepNumbers(after, odd({ scale: { x: 1, y: Infinity } }))).toBe(after);
  });

  it("should be looked at where something ready-made says where it stands and how large it is", () => {
    const piece = { ...createPiece(EPieceKind.PANEL, { x: 0, y: 0 }, { x: 10, y: 10 }, { width: 1920, height: 1080 }), without: [], isArranged: false };
    const document = { ...DOCUMENT, groups: [{ id: "panel", name: "Panel", group: null, piece }] };
    const odd = (change: object): typeof document => ({ ...document, groups: document.groups.map(group => ({ ...group, piece: { ...piece, ...change } })) });

    expect(keepNumbers(DOCUMENT, document)).toBe(document);
    expect(keepNumbers(document, odd({ place: { x: 0, y: Number.NaN } }))).toBe(document);
    expect(keepNumbers(document, odd({ size: { x: Infinity, y: 1 } }))).toBe(document);
  });
});
