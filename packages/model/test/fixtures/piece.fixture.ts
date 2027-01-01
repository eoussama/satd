import type { IDocument } from "../../src/types/document.type.ts";
import type { IPalette } from "../../src/types/palette.type.ts";
import type { IPiece } from "../../src/types/piece.type.ts";

import { EPieceKind } from "../../src/enums/piece-kind.enum.ts";
import { createDocument } from "../../src/helpers/document.helper.ts";
import { createPieceValues } from "../../src/helpers/piece.helper.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";



/**
 * @description
 * Say of a group that it is a button
 *
 * @param piece - What is other about it than that of the tests
 * @returns What the group says
 */
export function toButton(piece: Partial<IPiece> = {}): IPiece {
  return {
    kind: EPieceKind.BUTTON,
    version: 1,
    place: { x: 200, y: Math.fround(140.1) },
    size: { x: 80, y: 24 },
    screen: { width: 1920, height: 1080 },
    values: createPieceValues(EPieceKind.BUTTON),
    without: [],
    isArranged: false,
    ...piece,
  };
}

/**
 * @description
 * Make a document with a button in it, of two parts, and something that was put into the button
 *
 * @param piece - What is other about the button than about that of the tests
 * @param palettes - The palettes of the document, none unless given
 * @returns The document
 */
export function toButtonDocument(piece: Partial<IPiece> = {}, palettes: ReadonlyArray<IPalette> = []): IDocument {
  return createDocument({
    name: "Shop",
    groups: [{ id: "buy", name: "Buy", group: null, piece: toButton(piece) }],
    textdraws: [
      createTextDraw({ id: "fill", name: "fill", group: "buy", part: "button_fill" }),
      createTextDraw({ id: "label", name: "label", group: "buy", part: "button_label", own: ["color"] }),
      createTextDraw({ id: "star", name: "star", group: "buy" }),
    ],
    palettes,
  });
}
