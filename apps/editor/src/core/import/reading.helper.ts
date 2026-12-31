import type { IDocument } from "@satd/model";
import type { IPawnImport, IPawnImported, IPawnLocatedIssue, TPawnCall } from "@satd/pawn";

import type { IReadArgument, IReadTextDraw } from "../types/export.type.ts";
import type { IReading, IReadNote } from "../types/reading.type.ts";

import { ESeverity, isPreviewFont, isSpriteFont } from "@satd/model";
import { EPawnArgument, EPawnCall, EPawnIssueCode, getArgumentValue, importPawn, toColorNames } from "@satd/pawn";
import { describeUnwritten, showHidden } from "../character/describe.helper.ts";
import { findLineStarts, toLineRange } from "../code/code.helper.ts";
import { COLOR_ARGUMENTS } from "../export/options.helper.ts";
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
 * Leave out what the pawn package says of a call that shows, hides or destroys a TextDraw it could not find. There is nothing to read of one.
 *
 * @param script - What the pawn package read
 * @returns What it says of the code, without those
 */
function sortIssues(script: IPawnImport): ReadonlyArray<IPawnLocatedIssue> {
  const lookless = new Set(script.unattributed.filter(({ call }) => LOOKLESS_CALLS.has(call)).map(({ range }) => range.start));

  return script.issues.filter(({ code, range }) => code !== EPawnIssueCode.UNATTRIBUTED_CALL || !lookless.has(range.start));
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
  const { defines, textdraws } = script;
  const colors = toColorNames(defines.map(({ name }) => name));
  const issues: ReadonlyArray<TSaid> = [...sortIssues(script).map(issue => toSaid(issue, source)), ...textdraws.flatMap(findUnsent)];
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
      named: Object.fromEntries(COLOR_ARGUMENTS.flatMap(([field, argument]) => {
        const named = imported.named[argument];

        return named === undefined ? [] : [[field, named] as const];
      })),
    })),
    colors: defines.map(({ name: define, value: color }, index) => ({ define, name: colors[index] ?? define, color })),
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
