import type { ITextDraw } from "@satd/model";
import type { ICommand } from "../types/command.type.ts";

import { EPieceValue } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ASKS } from "../consts/ask.const.ts";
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
import { toTextAim } from "../typing/aim.helper.ts";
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
 * Put the caret in the field of the text of what is ready-made and selected alone, if it has one of its own: the words of a button, or the title of a window
 *
 * @returns Whether it has one
 */
export function askPieceText(): boolean {
  const [piece, ...others] = readPieces();
  const hasText = piece !== undefined && others.length === 0 && listPieceFields([piece]).some(({ setting }) => setting.kind === EPieceValue.TEXT);

  if (hasText) {
    showHalf(EHalf.PROPERTIES);
    usePropertiesStore.getState().ask(EAsk.TEXT);
  }

  return hasText;
}

/**
 * @description
 * Change what the selected TextDraw shows. A text is typed right on the canvas, where there is anything of it there to type into.
 * Everything else is changed in the properties, which are opened for it: the caret is put in the field of any other text,
 * and what picks the texture of a sprite or the model of a preview opens, or what picks the color of a box.
 * Where nothing is known of the user's game there are no textures to pick from, and the caret goes in the field that names one.
 * With a guide selected the caret goes in the field of where the guide is.
 * While a tool is taken up that draws, one of its kind is put in the middle of what is looked at first, and it is that one that is changed.
 * A prefab that is put there is left as it is. What is ready-made has its text changed, where it has one.
 */
export const editContentCommand: ICommand = {
  id: ECommand.EDIT_CONTENT,
  title: "Edit content",
  words: "change the text, type on the canvas, change the sprite, texture, model",
  group: ECommandGroup.EDIT,
  shortcuts: ["enter"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => readEdited() !== undefined || readSelectedGuide() !== null || isDrawTool(useToolStore.getState().tool),
  run: () => {
    const { tool } = useToolStore.getState();

    if (isDrawTool(tool)) {
      addDrawn(tool);

      if (askPieceText()) {
        return;
      }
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
