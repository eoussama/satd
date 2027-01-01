import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";
import type { ICommand } from "../types/command.type.ts";
import type { ITypingAim } from "../types/typing.type.ts";

import { EPieceSetting, EPieceValue, listGroupTextDraws } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ASKS } from "../consts/ask.const.ts";
import { PIECE_FIELDS } from "../consts/piece-fields.const.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { readSelectedGuide } from "../guide/change.helper.ts";
import { showHalf } from "../panel/half.helper.ts";
import { readPieces } from "../piece/read.helper.ts";
import { listPieceFields } from "../piece/value.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { isDrawTool } from "../tool/kind.helper.ts";
import { toPieceAim, toTextAim } from "../typing/aim.helper.ts";
import { canTypeOn, typeOn } from "../typing/open.helper.ts";
import { addDrawn } from "./create.helper.ts";



/**
 * @description
 * Find the TextDraw whose content is edited: the one that is selected alone, and not a group that has no other in it
 *
 * @returns The TextDraw, or nothing when none, several or a group are selected
 */
function readEdited(): ITextDraw | undefined {
  const { selectedGroups } = useDocumentStore.getState();
  const selected = getSelectedTextDraws(useDocumentStore.getState());

  return selected.length === 1 && selectedGroups.length === 0 ? selected[0] : undefined;
}

/**
 * @description
 * Find what is ready-made and selected alone, as one. With all of it locked nothing is set on it.
 *
 * @returns Its group, or null where anything else is selected
 */
function readPiece(): TNullable<TPieceGroup> {
  const { history, locked } = useDocumentStore.getState();
  const [piece, ...others] = readPieces();

  return piece === undefined || others.length > 0 || listGroupTextDraws(history.present.state, [piece.id]).every(id => locked.has(id)) ? null : piece;
}

/**
 * @description
 * Check if something ready-made says a text of its own, which has a field in the properties: the words of a button, or the title of a window. A ring that says how full it is has none.
 *
 * @param piece - Its group
 * @returns True if it does, false otherwise
 */
function hasOwnText(piece: TPieceGroup): boolean {
  return listPieceFields([piece]).some(({ setting }) => setting.kind === EPieceValue.TEXT);
}

/**
 * @description
 * Find where the text of something ready-made is typed right on the canvas
 *
 * @param piece - Its group
 * @returns Where what is typed goes, or null where nothing of a text it is set to is there to type into
 */
function readPieceAim(piece: TPieceGroup): TNullable<ITypingAim> {
  const { history, locked } = useDocumentStore.getState();
  const aim = toPieceAim(history.present.state, piece, locked);

  return aim !== null && canTypeOn(aim.textdraw) ? aim : null;
}

/**
 * @description
 * Change the text of what is ready-made and selected alone, and leave it selected as one: right on the canvas, or in its field in the properties
 * where there is nothing of it on the canvas to type into
 *
 * @returns Whether it has a text
 */
export function editPieceText(): boolean {
  const piece = readPiece();
  const aim = piece === null ? null : readPieceAim(piece);

  if (aim !== null) {
    typeOn(aim);
  }
  else if (piece !== null && hasOwnText(piece)) {
    showHalf(EHalf.PROPERTIES);
    usePropertiesStore.getState().ask(EAsk.TEXT);
  }
  else {
    return false;
  }

  return true;
}

/**
 * @description
 * Go on to the text of what is ready-made once that was put on the canvas, where it has one of its own. One that says how full it is goes on saying that.
 *
 * @returns Whether it has one
 */
export function editNewPieceText(): boolean {
  const piece = readPiece();

  return piece !== null && hasOwnText(piece) && editPieceText();
}

/**
 * @description
 * Tell what the text of what is ready-made and selected alone is changed with, as a menu calls it
 *
 * @returns The words, or null where none is selected that has a text
 */
export function getPieceTextLabel(): TNullable<string> {
  const piece = readPiece();

  return piece !== null && (hasOwnText(piece) || readPieceAim(piece) !== null) ? PIECE_FIELDS[piece.piece.kind].find(({ setting }) => setting.key === EPieceSetting.TEXT)?.action ?? null : null;
}

/**
 * @description
 * Change what the selected TextDraw shows. A text is typed right on the canvas, where there is anything of it there to type into.
 * Everything else is changed in the properties, which are opened for it: the caret is put in the field of any other text,
 * and what picks the texture of a sprite or the model of a preview opens, or what picks the color of a box.
 * Where nothing is known of the user's game there are no textures to pick from, and the caret goes in the field that names one.
 * With a guide selected the caret goes in the field of where the guide is.
 * What is ready-made and selected as one has its text typed as a text has, and stays selected as one. Its shortcut selects what is in it then, as in any group.
 * While a tool is taken up that draws, one of its kind is put in the middle of what is looked at first, and it is that one that is changed.
 * A prefab that is put there is left as it is, and so is what is ready-made and has no text of its own.
 */
export const editContentCommand: ICommand = {
  id: ECommand.EDIT_CONTENT,
  title: "Edit content",
  words: "change the text, type on the canvas, change the sprite, texture, model",
  group: ECommandGroup.EDIT,
  shortcuts: ["enter"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readEdited() !== undefined || readSelectedGuide() !== null || isDrawTool(useToolStore.getState().tool) || getPieceTextLabel() !== null,
  run: () => {
    const { tool } = useToolStore.getState();

    if (isDrawTool(tool)) {
      addDrawn(tool);
    }

    if (isDrawTool(tool) ? editNewPieceText() : editPieceText()) {
      return;
    }

    const textdraw = readEdited();
    const ask = textdraw !== undefined ? ASKS[getTextDrawKind(textdraw)] : readSelectedGuide() !== null ? EAsk.GUIDE : null;

    if (ask === null) {
      return;
    }

    if (ask === EAsk.TEXT && textdraw !== undefined && canTypeOn(textdraw)) {
      typeOn(toTextAim(textdraw));

      return;
    }

    showHalf(EHalf.PROPERTIES);
    usePropertiesStore.getState().ask(ask);
  },
};
