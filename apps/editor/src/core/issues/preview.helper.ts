import type { ITextDraw } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";
import type { IPreviewNote } from "../types/preview.type.ts";

import { ESeverity, isPreviewFont } from "@satd/model";
import { EPreviewIssue } from "../enums/preview-issue.enum.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { toModelNumber } from "../preview/command.helper.ts";



/**
 * @description
 * List what the user's own game has to say of the model previews of a document: why one has no picture,
 * and what of a picture is not as the user may expect, each as an issue of its own.
 * What was found of a model the preview no longer shows is no news of the one it shows now, and is left out.
 *
 * @param textdraws - The TextDraws of the document
 * @param notes - What each preview came to, by the id of its TextDraw
 * @returns The issues, in the order of the document
 */
export function findPreviewIssues(textdraws: ReadonlyArray<ITextDraw>, notes: ReadonlyMap<string, IPreviewNote>): Array<IEditorIssue> {
  if (notes.size === 0) {
    return [];
  }

  return textdraws.flatMap(({ id, font, preview }) => {
    const note = notes.get(id);

    return note === undefined || !isPreviewFont(font) || note.model !== toModelNumber(preview.model)
      ? []
      : note.reasons.map(message => ({
          code: note.lack === EPreviewLack.AWAY ? EPreviewIssue.AWAY : EPreviewIssue.NOTED,
          severity: ESeverity.WARNING,
          textdrawId: id,
          message,
        }));
  });
}
