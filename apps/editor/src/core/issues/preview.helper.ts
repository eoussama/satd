import type { ITextDraw } from "@satd/model";

import type { TPreviewIssue } from "../enums/preview-issue.enum.ts";
import type { IEditorIssue } from "../types/issue.type.ts";
import type { IPreviewNote } from "../types/preview.type.ts";

import { ESeverity, isPreviewFont } from "@satd/model";
import { EPreviewIssue } from "../enums/preview-issue.enum.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { toModelNumber } from "../preview/command.helper.ts";



/**
 * @description
 * Tell what kind of issue something that is said of a preview is, by what would help
 *
 * @param note - What the preview came to
 * @param isLost - Whether it is said of a custom model whose files this browser does not have
 * @returns The kind of issue
 */
function toCode(note: IPreviewNote, isLost: boolean): TPreviewIssue {
  if (isLost) {
    return EPreviewIssue.LOST;
  }

  return note.lack === EPreviewLack.AWAY ? EPreviewIssue.AWAY : EPreviewIssue.NOTED;
}

/**
 * @description
 * List what the user's own game has to say of the model previews of a document: why one has no picture,
 * and what of a picture is not as the user may expect, each as an issue of its own.
 * What was found of a model the preview no longer shows is no news of the one it shows now, and is left out.
 *
 * @param textdraws - The TextDraws of the document
 * @param notes - What each preview came to, by the id of its TextDraw
 * @param lost - The numbers of the custom models whose files this browser does not have, which is what is said of them first
 * @returns The issues, in the order of the document
 */
export function findPreviewIssues(textdraws: ReadonlyArray<ITextDraw>, notes: ReadonlyMap<string, IPreviewNote>, lost: ReadonlySet<number>): Array<IEditorIssue> {
  if (notes.size === 0) {
    return [];
  }

  return textdraws.flatMap(({ id, font, preview }) => {
    const note = notes.get(id);

    return note === undefined || !isPreviewFont(font) || note.model !== toModelNumber(preview.model)
      ? []
      : note.reasons.map((message, index) => ({
          code: toCode(note, index === 0 && lost.has(note.model)),
          severity: ESeverity.WARNING,
          textdrawId: id,
          message,
        }));
  });
}
