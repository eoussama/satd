import type { TNullable } from "@eoussama/core";
import type { IDocument, TPieceKind } from "@satd/model";
import type { ISize } from "@satd/viewport";

import { createDocument, EScope } from "@satd/model";
import { createPiece, getUsualSize } from "@satd/piece";
import { createPieceContent } from "@satd/prefab";
import { useViewStore } from "../../state/view.state.ts";
import { PIECE_KINDS, PIECE_TITLES } from "../consts/piece.const.ts";



/**
 * @description
 * What was laid out last, with the screen that was for
 */
let kept: TNullable<readonly [screen: ISize, documents: ReadonlyMap<TPieceKind, IDocument>]> = null;

/**
 * @description
 * Read what each kind looks like that comes ready-made, as it is put on the target screen without being drawn. It is laid out once for each screen,
 * so that whoever draws a picture of it has the same document each time.
 *
 * @param screen - The target screen, which is the one that shows unless given
 * @returns A document for each kind, with nothing else in it
 */
export function readUsualPieces(screen: ISize = useViewStore.getState().screen): ReadonlyMap<TPieceKind, IDocument> {
  if (kept === null || kept[0].width !== screen.width || kept[0].height !== screen.height) {
    kept = [screen, new Map(PIECE_KINDS.map((kind) => {
      const { groups, textdraws } = createPieceContent(createPiece(kind, { x: 0, y: 0 }, getUsualSize(kind, screen), screen), PIECE_TITLES[kind], EScope.GLOBAL);

      return [kind, createDocument({ name: PIECE_TITLES[kind], groups, textdraws })];
    }))];
  }

  return kept[1];
}
