import type { ITextDraw } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";

import { DEFAULT_TEXTDRAW, ESeverity, isTextFont } from "@satd/model";
import { EClickIssue } from "../enums/click-issue.enum.ts";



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

  return textdraws.filter(({ font, selectable, textSize }) => selectable && isTextFont(font) && (textSize.x === x || textSize.y === y)).map(({ id }) => ({
    code: EClickIssue.BOUNDLESS,
    severity: ESeverity.WARNING,
    textdrawId: id,
    message: "It is selectable, but a number of its text size was never set. A click far beside it counts as one on it.",
  }));
}
