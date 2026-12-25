import type { IIssue } from "@satd/model";

import type { IScreenLayout } from "../types/layout.type.ts";

import { EIssueCode, ESeverity, MAX_TEXTURES } from "@satd/model";



/**
 * @description
 * List what the layout of a document knows to be wrong that the model alone cannot tell: which sprites and
 * model previews the game has no texture slot left for while the others are shown. The model counts them and says
 * that there are too many. The layout says which are the ones left out, and that the game draws each as text.
 * They are told in the order the document has them.
 *
 * @param layout - The layout of the document on the target screen
 * @param ids - The ids of the TextDraws of the document, in its order
 * @returns The issues, none while every picture that is shown has a slot
 */
export function findLayoutIssues(layout: IScreenLayout, ids: ReadonlyArray<string>): Array<IIssue> {
  return ids.filter(id => layout.slotless.has(id)).map(id => ({
    code: EIssueCode.TOO_MANY_TEXTURES,
    severity: ESeverity.WARNING,
    textdrawId: id,
    message: `The game holds ${MAX_TEXTURES} textures at once and has no slot left for this one while the others are shown, so it draws it as text.`,
  }));
}
