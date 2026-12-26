import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";
import type { IPawnHandle, IPawnImport, IPawnImported, IPawnLocatedIssue, TPawnCall } from "@satd/pawn";

import type { IReadArgument, IReadTextDraw } from "../types/export.type.ts";
import type { IReading, IReadNote } from "../types/reading.type.ts";

import { ESeverity, isPreviewFont, isSpriteFont } from "@satd/model";
import { EPawnArgument, EPawnCall, EPawnIssueCode, getArgumentValue, importPawn } from "@satd/pawn";
import { describeUnwritten, showHidden } from "../character/describe.helper.ts";
import { findLineStarts, toLineRange } from "../code/code.helper.ts";
import { toSeverities } from "../issues/issue.helper.ts";
import { countSentBytes, toSentText } from "../textdraw/sent.helper.ts";



/**
 * @description
 * Something to say of a place in the code
 */
type TSaid = Omit<IPawnLocatedIssue, "code">;

/**
 * @description
 * The calls that change nothing of how a TextDraw looks. There is nothing to read of one, whatever TextDraw it is for.
 */
const LOOKLESS_CALLS: ReadonlySet<TPawnCall> = new Set([EPawnCall.SHOW, EPawnCall.HIDE, EPawnCall.DESTROY]);

/**
 * @description
 * Tell what is to be remembered of the code a TextDraw was read from: the setters it had, the arguments the TextDraw
 * does not hold, each with what the TextDraw was given in its place, and what the code keeps it in
 *
 * @param imported - The TextDraw, as the pawn package read it
 * @returns What is to be remembered
 */
function toRead(imported: IPawnImported): IReadTextDraw {
  const { textdraw, explicit, home, verbatim } = imported;
  const known = Object.values(EPawnArgument).flatMap((argument): Array<readonly [string, IReadArgument]> => {
    const source = verbatim[argument];

    return source === undefined ? [] : [[argument, { source, value: getArgumentValue(textdraw, argument) }]];
  });

  return { setters: explicit, arguments: Object.fromEntries(known), home };
}

/**
 * @description
 * Say what the pawn package says of some code, so that a character that does not show is named, and one a script has no byte for
 * is told from a value the code computes
 *
 * @param issue - What the package says
 * @param source - The code
 * @returns The same, in those words
 */
function toSaid(issue: IPawnLocatedIssue, source: string): TSaid {
  const written = source.slice(issue.range.start, issue.range.end);
  const isText = issue.code === EPawnIssueCode.COMPUTED_ARGUMENT && /^[!\\]*"[^"]*"$/.test(written);

  return { ...issue, message: (isText ? describeUnwritten(written) : null) ?? showHidden(issue.message) };
}

/**
 * @description
 * Find what an array of TextDraws is asked for by a number the code does not have, such as hud[i] where the code creates hud[0] and hud[1]
 *
 * @param written - The call, as written
 * @param handles - What the code calls the TextDraws it creates
 * @returns What the call names, without its spaces, or null when it names no array of theirs or a place in one that has none
 */
function findOpenIndex(written: string, handles: ReadonlyArray<IPawnHandle>): TNullable<string> {
  const tight = written.replaceAll(/\s/g, "");

  for (const { variable, indexes } of handles) {
    const [found, own = ""] = new RegExp(`(?<![\\w@])${variable}((?:\\[[^[\\]]*\\]){${indexes.length}})(?!\\[)`).exec(tight) ?? [];
    const named = own.slice(1, -1).split("][");
    const open = named.filter((index, at) => index !== indexes[at]?.replaceAll(/\s/g, ""));

    if (found !== undefined && open.length === 1 && !/^\d*$/.test(open[0] ?? "")) {
      return found;
    }
  }

  return null;
}

/**
 * @description
 * Sort out what the pawn package says of the calls it could give to no TextDraw. One that shows, hides or destroys is not told of.
 * One for a place of an array of TextDraws only the running script knows, as in a loop over them, is told of as that:
 * the package says that the code does not create it.
 *
 * @param script - What the pawn package read
 * @param source - The code
 * @returns What it says of the code, without the ones there is nothing to say of
 */
function sortIssues(script: IPawnImport, source: string): ReadonlyArray<IPawnLocatedIssue> {
  const calls = new Map(script.unattributed.map(call => [call.range.start, call]));
  const handles = [...new Map(script.textdraws.map(({ handle }) => [`${handle.variable}[${handle.indexes.join("][")}`, handle])).values()];

  return script.issues.flatMap((issue) => {
    const call = issue.code === EPawnIssueCode.UNATTRIBUTED_CALL ? calls.get(issue.range.start) : undefined;

    if (call === undefined) {
      return [issue];
    }

    if (LOOKLESS_CALLS.has(call.call)) {
      return [];
    }

    const open = findOpenIndex(source.slice(call.range.start, call.range.end), handles);

    return [open === null ? issue : { ...issue, message: `The code does not tell which TextDraw ${open} is, so what ${call.name} sets is left out.` }];
  });
}

/**
 * @description
 * Tell of a text the editor shows and writes otherwise than the code does: one that ends in a space, which the game loses
 * a line for, and one with nothing in it. The TextDraw keeps the text as the code has it. A text the code computes is not told of,
 * since that is written back as it is.
 *
 * @param imported - The TextDraw, as the pawn package read it
 * @returns What there is to say, nothing when the text is written as it is
 */
function findUnsent(imported: IPawnImported): Array<TSaid> {
  const { create, textdraw: { font, id, text } } = imported;
  const written = create.arguments.find(({ argument }) => argument === EPawnArgument.TEXT);

  if (written === undefined || written.isLocked || isPreviewFont(font) || toSentText(text) === text) {
    return [];
  }

  const message = countSentBytes(text) === 0
    ? "There is nothing in the text, and the game draws no line for it. It is shown and exported as _, a blank line."
    : `A SA-MP server sends the space at its end, and the game then ${isSpriteFont(font) ? "finds no texture" : "draws no last line"}. It is shown and exported without the space.`;

  return [{ severity: ESeverity.WARNING, textdrawId: id, range: written.range, message, isGuess: true }];
}

/**
 * @description
 * Read the TextDraws some Pawn code creates, and sort what there is to say of the code: what the pawn package could not read,
 * and what was read as something the code does not plainly say. Nothing of the document changes.
 *
 * @param source - The code
 * @returns What was read
 */
export function readScript(source: string): IReading {
  const script = importPawn(source);
  const { textdraws } = script;
  const issues: ReadonlyArray<TSaid> = [...sortIssues(script, source).map(issue => toSaid(issue, source)), ...textdraws.flatMap(findUnsent)];
  const starts = findLineStarts(source);
  const severities = toSeverities(issues);
  const names = new Map(textdraws.map(({ textdraw }) => [textdraw.id, textdraw.name]));

  /**
   * @description
   * Say what there is to say of the code, under the name of the TextDraw it is about.
   * What is about none is under the code itself, the first line of it.
   *
   * @param issue - What there is to say
   * @param index - Which of the things there are to say it is
   * @returns The note
   */
  const toNote = (issue: TSaid, index: number): IReadNote => {
    const range = toLineRange(starts, issue.range);
    const [written = ""] = source.slice(issue.range.start, issue.range.end).split("\n", 1);

    return {
      key: String(index),
      severity: issue.severity,
      title: names.get(issue.textdrawId ?? "") ?? written.trim(),
      place: `Line ${range.start + 1}`,
      message: issue.message,
      range,
    };
  };

  const notes = issues.map((issue, index) => [issue.isGuess, toNote(issue, index)] as const);

  return {
    source,
    textdraws: textdraws.map(imported => ({
      textdraw: imported.textdraw,
      handle: imported.handle.text,
      range: toLineRange(starts, imported.create.range),
      severity: severities.get(imported.textdraw.id) ?? null,
      read: toRead(imported),
    })),
    unread: notes.filter(([isGuess]) => !isGuess).map(([, note]) => note),
    guessed: notes.filter(([isGuess]) => isGuess).map(([, note]) => note),
  };
}

/**
 * @description
 * Check if some text is Pawn code that creates a TextDraw
 *
 * @param source - The text
 * @returns True if it is, false for any other text
 */
export function createsTextDraws(source: string): boolean {
  return importPawn(source).textdraws.length > 0;
}

/**
 * @description
 * Count the TextDraws that were read under a name a TextDraw of a document has. Added to the document, each gets another.
 *
 * @param reading - What was read
 * @param document - The document
 * @returns How many there are
 */
export function countTakenNames(reading: IReading, document: IDocument): number {
  const taken = new Set(document.textdraws.map(textdraw => textdraw.name));

  return reading.textdraws.filter(({ textdraw }) => taken.has(textdraw.name)).length;
}
