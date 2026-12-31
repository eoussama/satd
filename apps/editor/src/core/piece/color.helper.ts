import type { TNullable } from "@eoussama/core";
import type { INamedColor, IPiece, TPieceSetting } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import type { IColorFollowing } from "../types/palette.type.ts";
import type { IPieceField } from "../types/piece-field.type.ts";
import type { TPieceEdit } from "./value.helper.ts";

import { isSameNamed, withNamedSetting } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { editPieces } from "./value.helper.ts";



/*
 * How a color that is set on something ready-made follows one of a palette. As with any other color the number stands there all the same, and beside it
 * what it follows. Each part that has the color follows it too once the store has laid the thing out anew, and nothing here has to do with parts.
 */

/**
 * @description
 * Make the change that has a color something ready-made is set to follow one of a palette, or nothing anymore, which leaves the color as it is
 *
 * @param toKey - Tells which of its settings is the color. One it does not have is left.
 * @param named - What it is to follow, or null for nothing
 * @returns The change
 */
export function toLinkEdit(toKey: (piece: IPiece) => TPieceSetting, named: TNullable<INamedColor>): TPieceEdit {
  return piece => withNamedSetting(piece, toKey(piece), named ?? undefined);
}

/**
 * @description
 * Read what a color of several things follows that are ready-made
 *
 * @param pieces - Their groups
 * @param key - The setting that is the color
 * @returns What they follow, or null unless all of them follow the same with the same alpha
 */
export function getSharedLink(pieces: ReadonlyArray<TPieceGroup>, key: TPieceSetting): TNullable<INamedColor> {
  const [named, ...others] = pieces.map(({ piece }) => piece.named?.[key]);

  return named !== undefined && others.every(other => isSameNamed(other, named)) ? named : null;
}

/**
 * @description
 * Have a color of everything ready-made that is selected follow one of a palette, or nothing anymore, as one step
 *
 * @param field - The setting that is the color
 * @param named - What it is to follow, or null for nothing
 * @param label - What the step is called, which is as any change of the color unless given
 */
export function followPieces(field: Pick<IPieceField, "action" | "setting">, named: TNullable<INamedColor>, label: string = field.action): void {
  const { change, selectedGroups } = useDocumentStore.getState();

  change(label, document => editPieces(document, selectedGroups, toLinkEdit(() => field.setting.key, named)));
}

/**
 * @description
 * Move a gesture on a color of everything ready-made that is selected on, by what it would follow
 *
 * @param field - The setting that is the color
 * @param named - What it would follow
 */
export function showFollowed(field: Pick<IPieceField, "setting">, named: INamedColor): void {
  const { selectedGroups, updateGesture } = useDocumentStore.getState();

  updateGesture(document => editPieces(document, selectedGroups, toLinkEdit(() => field.setting.key, named)));
}

/**
 * @description
 * Tell what a color of what is ready-made and selected has to do with palettes, for the field it is changed in
 *
 * @param pieces - Their groups
 * @param field - The setting that is the color
 * @returns What it follows, and what has it follow another one
 */
export function toPieceFollowing(pieces: ReadonlyArray<TPieceGroup>, field: IPieceField): IColorFollowing {
  return {
    named: getSharedLink(pieces, field.setting.key),
    follow: (named, label) => followPieces(field, named, label),
    followNew: (named, make) => {
      const { selectedGroups } = useDocumentStore.getState();

      make(document => editPieces(document, selectedGroups, toLinkEdit(() => field.setting.key, named)));
    },
  };
}
