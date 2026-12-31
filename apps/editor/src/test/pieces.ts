import type { IDocument, IPiece, ITextDraw, IVector2, TPieceKind, TPieceValues } from "@satd/model";

import { createPiece, getUsualSize } from "@satd/piece";
import { createPieceContent, isPiece } from "@satd/prefab";
import { insertTextDraws } from "../core/document/document.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useViewStore } from "../state/view.state.ts";
import { nest } from "./groups.ts";



/**
 * @description
 * Put something ready-made into a document of the tests, made for the screen that shows
 *
 * @param document - The document
 * @param kind - What it is. Its group is called that.
 * @param values - What of its settings is not as it starts
 * @param place - Where its frame starts, at 100, 100 unless given
 * @param size - How large it is, as large as it is put without being drawn unless given
 * @returns The document with it over everything else
 */
export function putPiece(document: IDocument, kind: TPieceKind, values: TPieceValues = {}, place: IVector2 = { x: 100, y: 100 }, size?: IVector2): IDocument {
  const { screen } = useViewStore.getState();
  const shape = createPiece(kind, place, size ?? getUsualSize(kind, screen), screen);
  const { groups, textdraws } = createPieceContent({ ...shape, values: { ...shape.values, ...values } }, kind, 0);

  return insertTextDraws(document, textdraws, groups)[0];
}

/**
 * @description
 * Open a project with something ready-made in it and nothing else, selected as one
 *
 * @param kind - What it is
 * @param values - What of its settings is not as it starts
 * @param place - Where its frame starts, at 100, 100 unless given
 * @param size - How large it is, as large as it is put without being drawn unless given
 */
export function editPiece(kind: TPieceKind, values?: TPieceValues, place?: IVector2, size?: IVector2): void {
  useDocumentStore.getState().open(putPiece(nest(), kind, values, place, size));
  useDocumentStore.getState().select([], [kind]);
}

/**
 * @description
 * Read what the group of something ready-made says in the project that is on
 *
 * @param id - The id of the group, the first there is unless given
 * @returns What it says
 */
export function readSaid(id?: string): IPiece {
  const group = useDocumentStore.getState().history.present.state.groups.filter(isPiece).find(other => id === undefined || other.id === id);

  if (group === undefined) {
    throw new Error("Nothing in the project is ready-made");
  }

  return group.piece;
}

/**
 * @description
 * Read a TextDraw of the project that is on
 *
 * @param id - Its id
 * @returns The TextDraw
 */
export function readTextDraw(id: string): ITextDraw {
  const textdraw = useDocumentStore.getState().history.present.state.textdraws.find(other => other.id === id);

  if (textdraw === undefined) {
    throw new Error(`There is no ${id}`);
  }

  return textdraw;
}
