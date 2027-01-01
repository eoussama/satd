import type { IDocument, IPiece, IPieceShape, IVector2, TPieceKind, TPieceValues } from "@satd/model";

import type { TPieceGroup } from "../../src/index.ts";

import { createDocument } from "@satd/model";
import { createPiece, getUsualSize } from "@satd/piece";

import { createPieceContent, isPiece, settlePieces } from "../../src/index.ts";
import { nameIn } from "./prefab.fixture.ts";



/**
 * @description
 * The screen everything is made for
 */
export const SCREEN: IPieceShape["screen"] = { width: 1920, height: 1080 };

/**
 * @description
 * Make a document with something ready-made in it and nothing else
 *
 * @param kind - What it is
 * @param values - What of its settings is not as it starts
 * @param size - How large it is, as large as it is put without being drawn unless given
 * @returns The document. The group goes by the name of the kind.
 */
export function make(kind: TPieceKind, values: TPieceValues = {}, size: IVector2 = getUsualSize(kind, SCREEN)): IDocument {
  const shape = createPiece(kind, { x: 200, y: 140 }, size, SCREEN);

  return createDocument({ name: "Screen", ...createPieceContent({ ...shape, values: { ...shape.values, ...values } }, kind, 0) });
}

/**
 * @description
 * Change a document and have what is ready-made in it hold together, as the store of the editor does
 *
 * @param before - The document
 * @param change - Changes it
 * @param locked - The ids of the TextDraws that are locked, none unless given
 * @returns The document after that
 */
export function act(before: IDocument, change: (document: IDocument) => IDocument, locked: ReadonlyArray<string> = []): IDocument {
  const after = change(before);

  return settlePieces(before, after, { toNames: () => nameIn(after), isLocked: id => locked.includes(id) });
}

/**
 * @description
 * Read the group of something ready-made
 *
 * @param document - The document
 * @param id - The id of the group, the first there is unless given
 * @returns The group
 */
export function readPiece(document: IDocument, id?: string): TPieceGroup {
  const group = document.groups.filter(isPiece).find(other => id === undefined || other.id === id);

  if (group === undefined) {
    throw new Error("Nothing in the document is ready-made");
  }

  return group;
}

/**
 * @description
 * Have the group of something ready-made say something else
 *
 * @param change - What is other
 * @param id - The id of the group, the first there is unless given
 * @returns Changes a document so
 */
export function say(change: Partial<IPiece>, id?: string): (document: IDocument) => IDocument {
  return document => ({ ...document, groups: document.groups.map(group => group === readPiece(document, id) ? { ...group, piece: { ...group.piece!, ...change } } : group) });
}

/**
 * @description
 * Set something ready-made
 *
 * @param values - What it is set to
 * @returns Changes a document so
 */
export function set(values: TPieceValues): (document: IDocument) => IDocument {
  return document => say({ values: { ...readPiece(document).piece.values, ...values } })(document);
}
