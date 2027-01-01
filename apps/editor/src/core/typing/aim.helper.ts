import type { TNullable } from "@eoussama/core";
import type { IDocument, IPiece, ITextDraw } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import type { ITypingAim } from "../types/typing.type.ts";

import { EOwnField, EPieceSetting, EPieceText } from "@satd/model";
import { withPieceValue } from "@satd/piece";
import { TEXT_FIELD } from "../consts/fields.const.ts";
import { PIECE_FIELDS } from "../consts/piece-fields.const.ts";
import { findPieceLabel } from "../piece/label.helper.ts";
import { editPieces } from "../piece/value.helper.ts";
import { editTextDraws, toSetEdit } from "../properties/edit.helper.ts";



/*
 * Where what is typed on the canvas goes. It is what the field of the same text in the properties would change, so that a text comes out the same whichever of the two
 * it is typed in: the text of a TextDraw that is selected by itself, and what something ready-made is set to that is selected as one.
 * What follows from that, such as a setting of a prefab, is up to the document store, as it is for the fields.
 */

/**
 * @description
 * Have what is typed be the text of a TextDraw
 *
 * @param textdraw - The TextDraw
 * @returns Where it goes
 */
export function toTextAim(textdraw: ITextDraw): ITypingAim {
  return {
    textdraw,
    name: textdraw.name,
    action: TEXT_FIELD.action,
    write: (document, text) => editTextDraws(document, [textdraw.id], toSetEdit(TEXT_FIELD, text)),
  };
}

/**
 * @description
 * Set something ready-made to say a text. A ring that says how full it is can have that very text from before, which nobody sees, and says it only once it is told to.
 *
 * @param piece - What its group says
 * @param text - The text
 * @returns What its group says then, which is the very same where it says that text already
 */
function toText(piece: IPiece, text: string): IPiece {
  const { [EPieceSetting.TEXT]: said, [EPieceSetting.TEXT_KIND]: kind = EPieceText.OWN } = piece.values;

  return said === text && kind === EPieceText.OWN ? piece : { ...piece, values: withPieceValue(piece, EPieceSetting.TEXT, text) };
}

/**
 * @description
 * Have what is typed be what something ready-made is set to say. A ring that says how full it is says its own text from the first letter on.
 *
 * @param document - The document
 * @param group - Its group
 * @param locked - The ids of the TextDraws that are locked, which stay as they are whatever it is set to
 * @returns Where it goes, or null where no TextDraw of it has the letters it is set to: it has no text, or that was changed by hand, is locked or was taken out
 */
export function toPieceAim(document: IDocument, group: TPieceGroup, locked: ReadonlySet<string>): TNullable<ITypingAim> {
  const textdraw = findPieceLabel(document, group);
  const field = PIECE_FIELDS[group.piece.kind].find(({ setting }) => setting.key === EPieceSetting.TEXT);

  return textdraw === null || field === undefined || locked.has(textdraw.id) || textdraw.own?.includes(EOwnField.TEXT) === true
    ? null
    : {
        textdraw,
        name: group.name,
        action: field.action,
        write: (now, text) => editPieces(now, [group.id], piece => toText(piece, text)),
      };
}
