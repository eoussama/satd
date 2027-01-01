import type { ITextDraw } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";

import { t } from "@satd/language";
import { DEFAULT_TEXTDRAW, ESeverity, isTextFont } from "@satd/model";
import { EClickIssue } from "../enums/click-issue.enum.ts";
import { getTextSizeMeaning } from "../properties/meaning.helper.ts";
import { joinNames } from "../utils/names.ts";



/**
 * @description
 * Say of a text what of its text size is still to be set, by what the properties call each number of it, and what comes of leaving it.
 * It fits the three lines an issue has in the list.
 *
 * @param textdraw - The text, with at least one number of its text size as a TextDraw starts with it
 * @returns The message
 */
function sayBoundless(textdraw: ITextDraw): string {
  const meaning = getTextSizeMeaning(textdraw);
  const unset = (["x", "y"] as const).filter(axis => textdraw.textSize[axis] === DEFAULT_TEXTDRAW.textSize[axis]).map(axis => meaning[axis].label.toLowerCase());

  return t("issues.setItsUnsetUnderPlaceUntilThen", { unset: joinNames(unset) });
}

/**
 * @description
 * List the texts a player clicks far beside where they show. The game takes the place a text is clicked in from its text size alone,
 * and not from its letters or its box (docs/rendering/selection.md). The size a TextDraw starts with is twice as wide and more than twice
 * as high as the screen, so with either number of it left, a text takes the clicks that are meant for others, and nothing shows it.
 * A sprite and a model preview are as large as they are clicked, which is seen.
 *
 * @param textdraws - The TextDraws of the document
 * @returns The issues, in the order of the document
 */
export function findClickIssues(textdraws: ReadonlyArray<ITextDraw>): Array<IEditorIssue> {
  const { x, y } = DEFAULT_TEXTDRAW.textSize;

  return textdraws.filter(({ font, selectable, textSize }) => selectable && isTextFont(font) && (textSize.x === x || textSize.y === y)).map(textdraw => ({
    code: EClickIssue.BOUNDLESS,
    severity: ESeverity.WARNING,
    textdrawId: textdraw.id,
    message: sayBoundless(textdraw),
  }));
}
