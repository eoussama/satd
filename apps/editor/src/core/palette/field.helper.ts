import type { TNullable } from "@eoussama/core";
import type { INamedColor, ITextDraw } from "@satd/model";

import type { TTextDrawEdit } from "../properties/edit.helper.ts";
import type { IColorFollowing } from "../types/palette.type.ts";
import type { IColorField } from "../types/property.type.ts";

import { isSameNamed, withNamedColor } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { changeField, listReaders, toReadersEdit } from "../properties/readers.helper.ts";



/**
 * @description
 * Make the change that has a color of a TextDraw follow one of a palette, or nothing anymore, which leaves the color as it is.
 * The number that is drawn is brought to what it follows by the store of the document.
 *
 * @param field - The color
 * @param named - What it is to follow, or null for nothing
 * @returns The change
 */
export function toFollowEdit(field: Pick<IColorField, "key">, named: TNullable<INamedColor>): TTextDrawEdit {
  return textdraw => withNamedColor(textdraw, field.key, named ?? undefined);
}

/**
 * @description
 * Read what a color of several TextDraws follows, of those the game reads it for
 *
 * @param textdraws - The TextDraws
 * @param field - The color
 * @returns What they follow, or null unless all of them follow the same with the same alpha
 */
export function getSharedNamed(textdraws: ReadonlyArray<ITextDraw>, field: IColorField): TNullable<INamedColor> {
  const [named, ...others] = listReaders(field, textdraws).map(textdraw => textdraw.named?.[field.key]);

  return named !== undefined && others.every(other => isSameNamed(other, named)) ? named : null;
}

/**
 * @description
 * Tell what a color of the selected TextDraws has to do with palettes, for the field it is changed in
 *
 * @param textdraws - The TextDraws
 * @param field - The color
 * @returns What it follows, and what has it follow another one
 */
export function toFieldFollowing(textdraws: ReadonlyArray<ITextDraw>, field: IColorField): IColorFollowing {
  return {
    named: getSharedNamed(textdraws, field),
    follow: (named, label = field.action) => changeField({ ...field, action: label }, toFollowEdit(field, named)),
    followNew: (named, make) => {
      const { selection } = useDocumentStore.getState();
      const edit = toReadersEdit(field, toFollowEdit(field, named));

      make(document => editTextDraws(document, selection, edit));
    },
  };
}
