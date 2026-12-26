import type { IIssue, ITextDraw, TIssueCode } from "@satd/model";
import type { TPawnArgument } from "@satd/pawn";

import type { IExportSettings } from "../types/export.type.ts";
import type { IEditorIssue } from "../types/issue.type.ts";

import { EIssueCode } from "@satd/model";
import { EPawnArgument } from "@satd/pawn";
import { ARGUMENT_TITLES } from "../consts/argument.const.ts";
import { EScriptIssue } from "../enums/script-issue.enum.ts";
import { findKeptArguments } from "../export/options.helper.ts";



/**
 * @description
 * The rules of the model that the text of a sprite can break
 */
const SPRITE_ISSUES: ReadonlySet<TIssueCode> = new Set([EIssueCode.SPRITE_WITHOUT_COLON, EIssueCode.SPRITE_TEXT_TOO_LONG, EIssueCode.SPRITE_WITH_SLASH, EIssueCode.SPRITE_LIBRARY_TOO_LONG]);

/**
 * @description
 * Tell what of a TextDraw an export writes back as the script it was imported from computed it
 *
 * @param textdraw - The TextDraw as it is now
 * @param settings - How the project is exported
 * @returns Each argument that is, as the script had it, and none for a TextDraw of no script
 */
function readComputed(textdraw: ITextDraw, settings: IExportSettings): Partial<Record<TPawnArgument, string>> {
  const read = Object.hasOwn(settings.read, textdraw.id) ? settings.read[textdraw.id] : undefined;

  return read === undefined || !settings.pawn.keepsArguments ? {} : findKeptArguments(textdraw, read);
}

/**
 * @description
 * Say what of each TextDraw the script it was imported from computes, since the editor can only show another value in its place.
 * Nothing is said of what was changed since, which an export writes as it is here.
 *
 * @param textdraws - The TextDraws of the document
 * @param settings - How the project is exported
 * @returns A note for each TextDraw something is computed of, in the order of the document
 */
export function findScriptNotes(textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings): Array<IEditorIssue> {
  return textdraws.flatMap((textdraw) => {
    const sources = readComputed(textdraw, settings);
    const computed = Object.values(EPawnArgument).flatMap((argument) => {
      const source = sources[argument];

      return source === undefined ? [] : [`${ARGUMENT_TITLES[argument].toLowerCase()} (${source.replaceAll(/\s+/g, " ")})`];
    });

    return computed.length === 0
      ? []
      : [{ code: EScriptIssue.COMPUTED, severity: null, textdrawId: textdraw.id, message: `Computed by its script: ${computed.join(", ")}. An export writes that, until the value shown here is changed.` }];
  });
}

/**
 * @description
 * Leave out what the model finds wrong with the texture of a sprite whose script computes its name.
 * What the editor has in its place names none, and is not what the script is given.
 *
 * @param issues - What the model finds wrong
 * @param textdraws - The TextDraws of the document
 * @param settings - How the project is exported
 * @returns The issues that are left
 */
export function withoutComputedSprites(issues: ReadonlyArray<IIssue>, textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings): ReadonlyArray<IIssue> {
  if (!issues.some(({ code }) => SPRITE_ISSUES.has(code))) {
    return issues;
  }

  const computed = new Set(textdraws.filter(textdraw => readComputed(textdraw, settings)[EPawnArgument.TEXT] !== undefined).map(({ id }) => id));

  return issues.filter(({ code, textdrawId }) => !SPRITE_ISSUES.has(code) || !computed.has(textdrawId ?? ""));
}
