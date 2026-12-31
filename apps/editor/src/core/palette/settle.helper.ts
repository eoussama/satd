import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor, IPalette } from "@satd/model";

import { bringPalettes, readUsedPalettes, settleColors } from "@satd/model";
import { settlePieces } from "@satd/prefab";
import { usePaletteStore } from "../../state/palette.state.ts";
import { toSettling } from "../prefab/own.helper.ts";
import { carryLostColors } from "./lost.helper.ts";



/*
 * How the colors of a document and its palettes stay one thing.
 *
 * Nothing that changes a color knows of palettes: not the properties, not a tool, not a prefab, not the text. It gives a color a number, as it always did,
 * and the document is looked at once that is done, by the rules of @satd/model. The store of the document does it for the project that is on, with every change
 * and every move of a gesture. Whatever changes a document elsewhere, as one of a tab that is not on, does it with `settleAside`.
 *
 * - What follows a color of a palette the document does not have brings that along: the one of the browser, or the one it came with.
 *   One the document had was taken out of it, and is not brought back: what followed it is free.
 * - A palette the browser has as well goes with the last thing in the document that follows it, and does not come in for something that follows a color
 *   it does not have. One that is only in this project has no other home, and stays, and so does one that was there already and nothing followed before either.
 */

/**
 * @description
 * The documents that were made of the text they are written as, which has its palettes written down whether anything follows them or not
 */
const written = new WeakSet<IDocument>();

/**
 * @description
 * Say of a document that it is made of the text it is written as, before it is handed to the store: no palette goes for want of something that follows it
 *
 * @param document - The document
 */
export function markWritten(document: IDocument): void {
  written.add(document);
}

/**
 * @description
 * Check if a document was made of the text it is written as
 *
 * @param document - The document, as the store has it
 * @returns True if it was, false for one that anything else made
 */
export function isWritten(document: IDocument): boolean {
  return written.has(document);
}

/**
 * @description
 * Bring the colors of a document together with its palettes, once it was changed
 *
 * @param before - The document before
 * @param after - The document after, in which something can follow a palette it does not have
 * @param given - The palettes that came with what is new in it, for those the browser does not have. None did unless given.
 * @returns The document after with that, which is the very one it was where there is nothing to bring together
 */
export function settlePalettes(before: IDocument, after: IDocument, given: ReadonlyArray<IPalette> = []): IDocument {
  if (before === after) {
    return after;
  }

  const had = new Set(before.palettes.map(({ id }) => id));

  return settleColors(before, bringPalettes(after, [...usePaletteStore.getState().palettes, ...given].filter(({ id }) => !had.has(id))));
}

/**
 * @description
 * Let go of the palettes of a document that nothing follows since it was changed, and that the browser has. It comes after everything else:
 * whoever asks why a color is free, as a copy of a prefab does, can still tell that from one whose palette is gone.
 *
 * @param before - The document before
 * @param after - The document after
 * @param made - What the change made of the document, before anything of it was brought together
 * @param beside - What follows one beside the document, as the hover color of the project does. Nothing does unless given.
 * @returns The document after without them, which is the very one it was where there are none
 */
export function dropSpentPalettes(before: IDocument, after: IDocument, made: IDocument = after, beside: TNullable<INamedColor> = null): IDocument {
  if (written.has(made)) {
    // The store can have made another one of it by now.
    written.add(after);

    return after;
  }

  if (before === after || after.palettes.length === 0) {
    return after;
  }

  const toIds = ({ palettes }: Pick<IDocument, "palettes">): ReadonlySet<string> => new Set(palettes.map(({ id }) => id));
  const [had, known, was] = [toIds(before), toIds(usePaletteStore.getState()), readUsedPalettes(before)];
  // One that came with something that follows a color it does not have here has nothing to stay for either.
  const isNew = after.palettes.some(({ id }) => !had.has(id));
  const now = was.size === 0 && !isNew ? was : readUsedPalettes(after);
  const palettes = after.palettes.filter(({ id }) => now.has(id) || id === beside?.palette || !known.has(id) || (had.has(id) && !was.has(id)));

  return palettes.length === after.palettes.length ? after : { ...after, palettes };
}

/**
 * @description
 * Bring the colors and the palettes of a document together that no store holds, once it was changed: one of a tab that is not on, or of a prefab nobody has open.
 * What is ready-made in it is laid out anew with that.
 *
 * @param before - The document before
 * @param after - The document after
 * @param beside - What follows a palette beside the document, as the hover color of the project does. Nothing does unless given.
 * @returns The document after with that, which is the very one it was where there is nothing to bring together
 */
export function settleAside(before: IDocument, after: IDocument, beside: TNullable<INamedColor> = null): IDocument {
  const settled = settlePalettes(before, after);
  const next = dropSpentPalettes(before, settlePieces(before, settled, toSettling(settled)), after, beside);

  carryLostColors(before, next);

  return next;
}
