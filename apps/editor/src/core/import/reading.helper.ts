import type { IDocument } from "@satd/model";
import type { IPawnImported, IPawnLocatedIssue } from "@satd/pawn";

import type { IReadArgument, IReadTextDraw } from "../types/export.type.ts";
import type { IReading, IReadNote } from "../types/reading.type.ts";

import { EPawnArgument, importPawn } from "@satd/pawn";
import { findLineStarts, toLineRange } from "../code/code.helper.ts";
import { GUESSES } from "../consts/import.const.ts";
import { readArgument } from "../export/argument.helper.ts";
import { toSeverities } from "../issues/issue.helper.ts";
import { fillLostNumbers, findLostNumbers } from "./number.helper.ts";



/**
 * @description
 * Tell what is to be remembered of the code a TextDraw was read from: the setters it had, and the arguments the TextDraw
 * does not hold, each with what the TextDraw was given in its place
 *
 * @param imported - The TextDraw, as the pawn package read it
 * @returns What is to be remembered
 */
function toRead(imported: IPawnImported): IReadTextDraw {
  const { textdraw, explicit, verbatim } = imported;
  const known = Object.values(EPawnArgument).flatMap((argument): Array<readonly [string, IReadArgument]> => {
    const source = verbatim[argument];

    return source === undefined ? [] : [[argument, { source, value: readArgument(textdraw, argument) }]];
  });

  return { setters: explicit, arguments: Object.fromEntries(known) };
}

/**
 * @description
 * What is said, after what the package says, of an argument that comes to no number
 */
const LOST = "No TextDraw holds that, so it is kept as written.";

/**
 * @description
 * Read the TextDraws some Pawn code creates, and sort what the pawn package says of the code: what it could not read,
 * and what it read as something the code does not plainly say. Nothing of the document changes.
 * What comes to no number was not read either, whatever the package says of it.
 *
 * @param source - The code
 * @returns What was read
 */
export function readScript(source: string): IReading {
  const { textdraws, issues } = importPawn(source);
  const lost = textdraws.map(imported => findLostNumbers(imported));
  const lostPlaces = new Set(lost.flat().map(({ range }) => range.start));
  const starts = findLineStarts(source);
  const severities = toSeverities(issues);
  const names = new Map(textdraws.map(({ textdraw }) => [textdraw.id, textdraw.name]));

  /**
   * @description
   * Say what the package says of the code, under the name of the TextDraw it is about.
   * What is about none is under the code itself, the first line of it.
   *
   * @param issue - What the package says
   * @param index - Which of the things it says it is
   * @returns The note
   */
  const toNote = (issue: IPawnLocatedIssue, index: number): IReadNote => {
    const range = toLineRange(starts, issue.range);
    const [written = ""] = source.slice(issue.range.start, issue.range.end).split("\n", 1);

    return {
      key: String(index),
      severity: issue.severity,
      title: names.get(issue.textdrawId ?? "") ?? written.trim(),
      place: `Line ${range.start + 1}`,
      message: lostPlaces.has(issue.range.start) ? `${issue.message} ${LOST}` : issue.message,
      range,
    };
  };

  const notes = issues.map((issue, index) => [GUESSES.has(issue.code) && !lostPlaces.has(issue.range.start), toNote(issue, index)] as const);

  return {
    source,
    textdraws: textdraws.map((imported, index) => fillLostNumbers(imported, lost[index] ?? [])).map(imported => ({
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
