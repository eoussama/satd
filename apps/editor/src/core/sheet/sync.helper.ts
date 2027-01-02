import type { TNullable } from "@eoussama/core";
import type { ISheetChange, ISheetDeclaration, ISheetRange } from "@satd/dsl";
import type { IHistory } from "@satd/history";
import type { IDocument, IGroup, IPalette, ITextDraw } from "@satd/model";

import type { ISelected } from "../types/selected.type.ts";
import type { IReadSheet, ISheetDraft, ISheetReading, ISheetSaid, ISheetTyping, ISheetWritten } from "../types/sheet.type.ts";
import type { ITabWork } from "../types/tab.type.ts";

import { isDefined, wait } from "@eoussama/core";
import { applySheetChanges, findLineEnd, findLineStart, isSameSheetNames, parseSheet, printSheetPalette, renameSheetColors } from "@satd/dsl";
import { unfoldSheet } from "@satd/link";
import { ESeverity, isSamePalette } from "@satd/model";
import { claimPieces } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { SHEET_LIVE, SHEET_LONG, SHEET_MANY, SHEET_MISSES, SHEET_PAUSE, SHEET_REST, SHEET_SETTLE, SHEET_SLICE, SHEET_STEP } from "../consts/sheet.const.ts";
import { amendDocument } from "../document/amend.helper.ts";
import { listIds } from "../document/id.helper.ts";
import { carryTraces, forgetTraces } from "../document/trace.helper.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { carryOpen } from "../layers/fold.helper.ts";
import { markWritten } from "../palette/settle.helper.ts";
import { isSheetShown } from "../panel/sheet.helper.ts";
import { claimCopies, withNewestVersions, withVersionsOf } from "../prefab/claim.helper.ts";
import { keepWithTab } from "../tabs/keeper.helper.ts";
import { readWork } from "../tabs/work.helper.ts";
import { findChange, findChanges } from "./diff.helper.ts";
import { adoptPalettes, isSaid, toDocument } from "./document.helper.ts";
import { adoptGroups, isSameGroups, pairGroups } from "./groups.helper.ts";
import { describeWritten, OUTDATED_NOTE } from "./note.helper.ts";
import { loseColors, matchPalettes } from "./palettes.helper.ts";
import { findPicked, findPickedGroups } from "./place.helper.ts";
import { followSheet, readSheet, rereadSheet } from "./reading.helper.ts";
import { isAlike, isSameTextDraw } from "./same.helper.ts";
import { printText } from "./settings.helper.ts";
import { forgetTyped, noteTyped, shareTyped } from "./sharing.helper.ts";
import { writeSteps } from "./writing.helper.ts";



/*
 * How the text and the document stay one thing.
 *
 * There is one history, the document's. Each of its documents has a text, and going to a document takes its text along:
 * so an undo gives both back, whichever of the two the change was made in, and the text of before a drag is the one that was typed.
 *
 * - What is typed is read at once and becomes the document, as a step of its history. Letters that follow one another are one step.
 *   A line that cannot be read says nothing, and the TextDraw keeps what it had (document.helper.ts).
 * - TextDraws a half-typed text loses stay on the canvas for a moment. When there are fewer of them and more that is wrong,
 *   as after a brace is deleted or a comment is opened, the document waits until the text has them again or the typing has rested.
 *   What the user deletes whole leaves nothing wrong behind, and goes at once.
 * - A line that says which prefab a group is a copy of, what it is that is ready-made, or which part of either something is, is taken once the caret has left it. Half of it says that
 *   something is another part, or that a copy is none, and all the lines that go by that would be written anew under the caret.
 * - So is a line of the settings of a prefab, by which everything that takes the setting goes.
 * - So is the name of a color of a palette, or of the palette, that is typed over: half of it is another color, and nothing follows that.
 *   What is written with the old name gets the new one with it, in the same step (carryNames).
 * - In a document of hundreds of TextDraws a letter shows first, and the canvas goes along right after it.
 * - What changes the document anywhere else is written into the text as soon as the change is over, a slice at a time where it is a lot.
 *   While a drag goes on it is written several times a second, as long as that takes no more than a slice.
 * - A project that is left for another takes its text along with its tab. What was typed in it is taken as it is left, and what is yet to be written
 *   is written from what the tab has of it once somebody asks, as keeping the project does.
 * - With the panel closed, or the Pawn code in its place, nothing is written until somebody asks for the text, as keeping the project does.
 *   Keeping it asks for it a slice at a time as well, and only a window that is hidden or left has all of it written at once.
 */

/**
 * @description
 * The statements of a line, each without what ends it. A text has any character in it.
 */
const STATEMENTS = /(?:[^";{}]|"(?:\\.|[^"\\])*"?)+/g;

/**
 * @description
 * A statement that says which prefab a group is a copy of and what it was given, what it is that is ready-made, or which part of either something is
 */
const OF_COPY = /^\s*(?:part|prefab(?:-settings)?|piece(?:-[a-z]+)?)\s*:/;

/**
 * @description
 * One that means nothing in what is no part, where it is taken out of the text
 */
const OF_PART = /^\s*own\s*:/;

/**
 * @description
 * The text of a document of the history, and what of it is the user's
 */
interface IKeptText {

  /**
   * @description
   * The text
   */
  readonly source: string;

  /**
   * @description
   * The text as the user typed it last, or null when the user typed none of it
   */
  readonly typed: TNullable<string>;
}

/**
 * @description
 * A change of the document that is being written into the text
 */
interface IJob {

  /**
   * @description
   * The document the text is to say
   */
  readonly document: IDocument;

  /**
   * @description
   * What is left to write
   */
  readonly steps: Generator<void, ISheetWritten>;
}

/**
 * @description
 * The letters that make one step of the history
 */
interface IBurst {

  /**
   * @description
   * What tells the step from the others
   */
  readonly count: number;

  /**
   * @description
   * What the step was begun under, or null for letters that are typed
   */
  readonly key: TNullable<string>;

  /**
   * @description
   * When the last of the letters was typed
   */
  readonly time: number;

  /**
   * @description
   * Where the first of what was typed stands
   */
  readonly start: number;

  /**
   * @description
   * Where the last of it ends
   */
  readonly end: number;
}

/**
 * @description
 * The text of each document of the history, for as long as the history has it
 */
const texts = new WeakMap<IDocument, IKeptText>();

/**
 * @description
 * The TextDraws the typing took off the document, by their ids, until they are typed again.
 * One whose brace is deleted and typed again a while later, or that is commented out and in again, is the one it was.
 */
const lost = new Map<string, ITextDraw>();

/**
 * @description
 * The palettes and colors the typing took off the document, until they are typed or pasted again. Each is the one it was then, for whatever follows it elsewhere.
 */
let lostColors: ReadonlyArray<IPalette> = [];

/**
 * @description
 * What is being written, or null while the text says the document
 */
let job: TNullable<IJob> = null;

/**
 * @description
 * The wait for the next slice of what is being written, while there is one
 */
let slicing: TNullable<ReturnType<typeof setTimeout>> = null;

/**
 * @description
 * The wait for a drag to be written while it goes on, while there is one
 */
let following: TNullable<ReturnType<typeof setTimeout>> = null;

/**
 * @description
 * Those who wait for the text to say the document, each told once it does
 */
let waiting: ReadonlyArray<() => void> = [];

/**
 * @description
 * How many times in a row what the drag that goes on changes could not be written in time
 */
let misses = 0;

/**
 * @description
 * The document the step began at that the user was told something of last, or null when nothing was told.
 * What is told of a drag as it begins holds for all of it.
 */
let told: TNullable<IDocument> = null;

/**
 * @description
 * The wait for the typing to rest, while something typed is yet to be taken
 */
let resting: TNullable<ReturnType<typeof setTimeout>> = null;

/**
 * @description
 * The wait for what was typed to show before the canvas is drawn with it, while there is one
 */
let showing: TNullable<number> = null;

/**
 * @description
 * How the letters typed last were typed
 */
let typing: TNullable<ISheetTyping> = null;

/**
 * @description
 * Where the caret went while something typed was yet to be taken, or null where it did not go anywhere since. What was typed in a palette it left
 * comes to the browser once it is taken.
 */
let wentTo: TNullable<number> = null;

/**
 * @description
 * The step of the history that is being typed
 */
let burst: IBurst = { count: 0, key: null, time: Number.NEGATIVE_INFINITY, start: 0, end: 0 };

/**
 * @description
 * The document the text says as it was typed last, for as long as the one that is edited has more than was typed: other ids, or that something of a copy is its own.
 * That is written beside what was typed. It is null otherwise.
 */
let typedAs: TNullable<IDocument> = null;

/**
 * @description
 * The document an undo or a redo went to last, or null while none did
 */
let traveledTo: TNullable<IDocument> = null;

/**
 * @description
 * Check if what the text says now is what an undo or a redo went to, which takes the caret to what changed. Whatever else is written into the text,
 * as what the copies of a prefab follow in another window, leaves it where somebody may be typing.
 *
 * @returns True if it is, false otherwise
 */
export function isTraveled(): boolean {
  return traveledTo !== null && useSheetStore.getState().said?.document === traveledTo;
}

/**
 * @description
 * Check if a history went a step back or forth, and was not given a new one
 *
 * @param history - The history
 * @param before - The history before that
 * @returns True if it did, false otherwise
 */
function isTravel(history: IHistory<IDocument>, before: IHistory<IDocument>): boolean {
  const { state } = history.present;

  return state !== before.present.state && (state === before.past.at(-1)?.state || state === before.future[0]?.state);
}

/**
 * @description
 * Give up on a wait
 *
 * @param timer - The wait, or null when there is none
 * @returns Null, which is what is left of it
 */
function giveUp(timer: TNullable<ReturnType<typeof setTimeout>>): null {
  if (timer !== null) {
    clearTimeout(timer);
  }

  return null;
}

/**
 * @description
 * Give up on the wait for what was typed to show
 */
function stopShowing(): void {
  if (showing !== null) {
    cancelAnimationFrame(showing);
    showing = null;
  }
}

/**
 * @description
 * Check if the text shows in its panel
 *
 * @returns True if it does, false while the panel is closed or shows something else
 */
function isShown(): boolean {
  return isSheetShown(useSettingsStore.getState().settings, ESheetTab.TEXT);
}

/**
 * @description
 * Read the document as it is now
 *
 * @returns The document
 */
function readPresent(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Check if the project that is on is a prefab, whose text has its settings
 *
 * @returns True if it is, false otherwise
 */
function isPrefab(): boolean {
  return useProjectStore.getState().prefab !== null;
}

/**
 * @description
 * Check if a drag goes on, which has the document change with every move of the pointer
 *
 * @returns True if one does, false otherwise
 */
function isDragged(): boolean {
  return useDocumentStore.getState().history.gesture !== null;
}

/**
 * @description
 * Take a text as the one of the document as it is now
 *
 * @param said - What the text says, and the document
 * @param typed - What it says as the user typed it last, or null
 * @param note - What the user is to know of what was written into it, nothing unless given
 */
function take(said: ISheetSaid, typed: TNullable<ISheetReading>, note: TNullable<string> = null): void {
  texts.set(said.document, { source: said.reading.source, typed: typed?.source ?? null });
  useSheetStore.getState().take(said, typed, note);
}

/**
 * @description
 * Begin with the text of the document as it is now: the one the project was kept with, or the document printed.
 * A text that does not say what the document is, as when another tool wrote the file, is brought to it: the document is what counts.
 * One that is written in groups, of a project that was kept before the document had any, gives the document its groups, and one that has palettes,
 * of a project that an editor kept that knows of none, gives them back.
 */
function start(): void {
  const { kept } = useSheetStore.getState();
  let document = readPresent();

  lost.clear();
  lostColors = [];
  forgetTyped();

  if (kept === null) {
    take({ reading: readSheet(printText(document)), document }, null);

    return;
  }

  const typed = readSheet(kept);

  for (const adopt of [adoptGroups, adoptPalettes]) {
    const adopted = adopt(document, typed);

    if (adopted !== null) {
      amendDocument(adopted);
      document = adopted;
    }
  }

  if (isSaid(typed, document)) {
    take({ reading: typed, document }, typed);

    return;
  }

  const [said] = toDocument(typed, document.name, null, document.palettes, { isPrefab: isPrefab() });
  const written = drain(writeSteps(typed, said, document, typed));

  // A copy of a project has another name than its text gives it, and nothing is wrong with that.
  const isCopy = isSaid(typed, { ...document, name: typed.name ?? document.name });

  take({ reading: written.reading, document }, written.typed, isCopy || isClaimed(said, document) ? null : OUTDATED_NOTE);
}

/**
 * @description
 * Check if a document is what a text says once what is made after something goes by what its TextDraws say. So it is as the answer of a chat is opened as a file,
 * which says on them what it changed and leaves the lines about the whole: those are brought to it, and nothing was wrong with the file.
 *
 * @param said - The document as the text says it
 * @param document - The document
 * @returns True if it is, false otherwise
 */
function isClaimed(said: IDocument, document: IDocument): boolean {
  const claimed = claim(said);

  return claimed !== said
    && claimed.textdraws.length === document.textdraws.length
    && isSameGroups(claimed.groups, document.groups)
    && claimed.textdraws.every((textdraw, index) => isDefined(document.textdraws[index]) && isSameTextDraw(textdraw, document.textdraws[index]));
}

/**
 * @description
 * Take every step that is left
 *
 * @param steps - The steps
 * @returns What they come to
 */
function drain<T>(steps: Generator<void, T>): T {
  let step = steps.next();

  while (step.done !== true) {
    step = steps.next();
  }

  return step.value;
}

/**
 * @description
 * Go to the text a document of the history has
 *
 * @param said - What the text says now, and its document
 * @param document - The document
 * @param text - Its text
 */
function travel(said: ISheetSaid, document: IDocument, text: IKeptText): void {
  const { typed } = useSheetStore.getState();
  const reading = followSheet(said.reading, text.source, findChanges(said.reading.source, text.source));
  const own = text.typed === null || text.typed === text.source ? reading : null;

  take({ reading, document }, text.typed === null ? null : own ?? (typed?.source === text.typed ? typed : followSheet(reading, text.typed, findChanges(text.source, text.typed))));
}

/**
 * @description
 * Tell those who wait for it that the text says the document
 */
function tellWaiting(): void {
  const told = waiting;

  waiting = [];
  told.forEach(tell => tell());
}

/**
 * @description
 * Have the step that is being typed stand where it does in the text once something was written beside it, so that what is typed next goes on right there
 *
 * @param before - The text as it was typed
 * @param after - The text with what was written into it
 */
function moveBurst(before: string, after: string): void {
  const changes = findChanges(before, after);
  const move = (place: number): number => changes.filter(({ end }) => end <= place).reduce((sum, { end, start, text }) => sum + text.length - (end - start), place);

  burst = { ...burst, start: move(burst.start), end: move(burst.end) };
  typing = typing === null ? null : { ...typing, from: move(typing.from), to: move(typing.to) };
}

/**
 * @description
 * Check if two lists of palettes are the same ones, with the same names and colors, in the same order
 *
 * @param first - A list
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
function isSamePalettes(first: ReadonlyArray<IPalette>, second: ReadonlyArray<IPalette>): boolean {
  return first === second || (first.length === second.length && first.every((palette, index) => isSamePalette(palette, second[index])));
}

/**
 * @description
 * Write into the text for as long as there is time what the document has and the text does not say
 *
 * @param budget - How long it may take, in milliseconds
 * @returns Whether the text says the document now
 */
function write(budget: number): boolean {
  const { draft, said, typed } = useSheetStore.getState();
  const document = readPresent();

  slicing = giveUp(slicing);

  if (said === null) {
    start();

    return true;
  }

  if (said.document === document) {
    job = null;

    return true;
  }

  // Only its guides are others, or a palette it does not have, which the text says nothing of: it is the text of this document as well,
  // with whatever is typed and still waits.
  if (said.document.textdraws === document.textdraws && said.document.groups === document.groups && said.document.settings === document.settings && said.document.name === document.name && isSamePalettes(said.document.palettes, document.palettes)) {
    const own = texts.get(said.document);

    if (own !== undefined) {
      texts.set(document, own);
    }

    job = null;
    useSheetStore.setState({ said: { ...said, document } });

    return true;
  }

  const text = draft === null ? texts.get(document) : undefined;

  if (text !== undefined) {
    job = null;
    travel(said, document, text);

    return true;
  }

  if (job?.document !== document) {
    // What was typed and not taken yet is the text by now. The document went on without it, and is what counts.
    const own = draft === null ? null : draft.reading ?? readSheet(draft.source);
    const from = own === null ? said : { reading: own, document: toDocument(own, document.name, said, said.document.palettes, { isPrefab: isPrefab() })[0] };

    resting = giveUp(resting);
    stopShowing();
    job = { document, steps: writeSteps(from.reading, from.document, document, own ?? typed, new Set(useDocumentStore.getState().selection)) };
  }

  const deadline = performance.now() + budget;
  let step = job.steps.next();

  while (step.done !== true && performance.now() < deadline) {
    step = job.steps.next();
  }

  if (step.done !== true) {
    return false;
  }

  const { reading, typed: own } = step.value;
  const origin = useDocumentStore.getState().history.past.at(-1)?.state ?? null;
  const note = describeWritten(step.value, own !== null) ?? (origin !== null && origin === told ? useSheetStore.getState().note : null);

  job = null;
  told = note === null ? null : origin;

  if (said.document === typedAs) {
    moveBurst(said.reading.source, reading.source);
  }

  take({ reading, document }, own, note);

  return true;
}

/**
 * @description
 * Bring the text to the document as it is now, for as long as there is time. What is left is gone on with in a moment.
 *
 * @param budget - How long it may take, in milliseconds
 * @returns Whether the text says the document now
 */
function follow(budget: number): boolean {
  const isThere = write(budget);

  if (isThere) {
    tellWaiting();
  }

  return isThere;
}

/**
 * @description
 * Bring the text to the document a slice at a time, so that the canvas never waits for it.
 * A drag that began meanwhile changes the document again: what is left is gone on with once it is over.
 */
function followSoon(): void {
  slicing = null;

  if (!isDragged() && !follow(SHEET_SLICE)) {
    slicing = setTimeout(followSoon, 0);
  }
}

/**
 * @description
 * Hear of a change of the document: write it into the text once it is over, and while a drag goes on as often as it is told of.
 * A drag that changes more than can be written in a slice, time after time, is written when it ends.
 */
function onDocument(): void {
  if (!isShown() && (waiting.length === 0 || isDragged())) {
    return;
  }

  if (!isDragged()) {
    following = giveUp(following);
    misses = 0;
    followSoon();

    return;
  }

  if (following === null && misses < SHEET_MISSES) {
    following = setTimeout(() => {
      following = null;

      if (follow(SHEET_SLICE)) {
        misses = 0;
      }
      else {
        misses++;
        job = null;
        // The drag may rest where it is, and tell of nothing more.
        onDocument();
      }
    }, SHEET_LIVE);
  }
}

/**
 * @description
 * Check if a text lost TextDraws to something that is wrong with it, which is what a text that is half typed looks like
 *
 * @param before - What the text the document says says
 * @param after - What the text says as it is typed now
 * @returns True if it has fewer rules and more errors, false otherwise
 */
function isHalfTyped(before: ISheetReading, after: ISheetReading): boolean {
  const count = (reading: ISheetReading): number => reading.faults.filter(fault => fault.severity === ESeverity.ERROR).length;

  return after.rules.length < before.rules.length && count(after) > count(before);
}

/**
 * @description
 * Check if a place in a text is in a statement of a kind, and not behind the semicolon that ends it
 *
 * @param source - The text
 * @param place - The place
 * @param kind - What such a statement looks like
 * @returns True if it is, false otherwise
 */
function isInStatement(source: string, place: number, kind: RegExp): boolean {
  const start = findLineStart(source, place);

  return Array.from(source.slice(start, findLineEnd(source, place)).matchAll(STATEMENTS)).some(({ 0: text, index }) => start + index <= place && place <= start + index + text.length && kind.test(text));
}

/**
 * @description
 * Check if a caret is in a line that says which prefab a group is a copy of, what it is that is ready-made, or which part of either something is, half of which says something else.
 * So does a line that said so in the text the document has and lost its name to the typing since.
 *
 * @param said - What the text said last that the document says as well
 * @param draft - The text as it is typed now, and what it says as far as that is known
 * @param place - Where the caret is
 * @returns True if it is, false otherwise
 */
function isTypingOfCopy(said: ISheetSaid, draft: ISheetDraft, place: number): boolean {
  const { reading, source } = draft;

  if (isInStatement(source, place, OF_COPY) || (reading?.rules.some(rule => rule.isLoose === true) === true && isInStatement(source, place, OF_PART))) {
    return true;
  }

  const { source: before } = said.reading;
  const change = said.document.groups.some(({ copy, piece }) => copy !== undefined || piece !== undefined) ? findChange(before, source) : null;

  if (change === null) {
    return false;
  }

  return !listTyped(before, source, change, place).includes("\n") && isInStatement(before, change.start, OF_COPY);
}

/**
 * @description
 * List where the names stand in the palettes of a text: those of the palettes, and those of their colors
 *
 * @param reading - What the text says
 * @returns The places
 */
function listNames(reading: ISheetReading): Array<ISheetRange> {
  return reading.palettes.flatMap(({ definitions, head }) => [head, ...definitions.map(({ name, start }) => ({ start, end: start + name.length }))]);
}

/**
 * @description
 * Check if a caret is still in the line of a palette whose name was typed over, that of a color or of the palette itself. While half of it is there the name
 * is that of nothing, or of another color. A line that goes or comes whole, as one that is cut or pasted does, is taken at once.
 *
 * @param said - What the text said last that the document says as well
 * @param source - The text as it is typed now
 * @param place - Where the caret is
 * @returns True if it is, false otherwise
 */
function isTypingOfName(said: ISheetSaid, source: string, place: number): boolean {
  const { palettes, source: before } = said.reading;
  const change = palettes.length === 0 ? null : findChange(before, source);

  if (change === null) {
    return false;
  }

  const isOver = (start: number, end: number): boolean => change.start <= end && change.end >= start;

  return !listTyped(before, source, change, place).includes("\n") && listNames(said.reading).some(({ end, start }) => isOver(start, end));
}

/**
 * @description
 * Check if a caret is still in the line of a setting of a prefab that was typed over. Half of its name is another setting, and half of its value is given to everything
 * that takes it. A line that goes or comes whole is taken at once.
 *
 * @param said - What the text said as it was taken last
 * @param source - The text now
 * @param place - Where the caret is
 * @returns True if it is, false otherwise
 */
function isTypingOfSetting(said: ISheetSaid, source: string, place: number): boolean {
  const { settings, source: before } = said.reading;
  const change = settings.length === 0 || !isPrefab() ? null : findChange(before, source);

  return change !== null && !listTyped(before, source, change, place).includes("\n") && settings.some(({ end, start }) => change.start > start && change.start < end);
}

/**
 * @description
 * Take all that was typed over, and what is between that and the caret: it is one line where nothing of it ends one
 *
 * @param before - The text before
 * @param source - The text now
 * @param change - What is another in it
 * @param place - Where the caret is
 * @returns What was there and what is there now, one after the other
 */
function listTyped(before: string, source: string, change: ISheetChange, place: number): string {
  return `${before.slice(change.start, change.end)}${source.slice(Math.min(change.start, place), Math.max(change.start + change.text.length, place))}`;
}

/**
 * @description
 * Check if a name that stands in the palettes of a text where another one stood was typed over that. It was where nothing but that name and its line is another,
 * and where letters are typed at several places at once, or a new line behind it. A text that is pasted over all there was, as the answer of an AI chat is,
 * or a block over another one, brings palettes of its own: those that were there go, and the browser and the other projects have them as they are.
 *
 * @param said - What the text said last that the document says as well
 * @param source - The text as it is now
 * @returns True if it was, false otherwise
 */
function isTypedOver(said: ISheetSaid, source: string): boolean {
  const { palettes, source: before } = said.reading;
  const change = palettes.length === 0 ? null : findChange(before, source);

  if (change === null) {
    return true;
  }

  const [replaced, written] = [before.slice(change.start, change.end), change.text].map(text => text.split("\n").length) as [number, number];

  return typing?.joins === true
    ? Math.abs(written - replaced) < 2
    : replaced + written === 2 && listNames(said.reading).filter(({ end, start }) => change.start < end && change.end > start).length < 2;
}

/**
 * @description
 * Check if what is typed waits for the caret to leave its line, since half of it says something else
 *
 * @param said - What the text said last that the document says as well
 * @param draft - The text as it is typed now, and what it says as far as that is known
 * @param place - Where the caret is
 * @returns True if it does, false otherwise
 */
function isWaitingForCaret(said: ISheetSaid, draft: ISheetDraft, place: number): boolean {
  return isTypingOfCopy(said, draft, place) || isTypingOfName(said, draft.source, place) || isTypingOfSetting(said, draft.source, place);
}

/**
 * @description
 * Have what is written with the name of a color go on to mean that color where the name was typed over, or where a palette came in that has one of that name.
 * What was written with a color that is gone is left: its line may be on its way to another place.
 *
 * @param said - What the text said before, and its document
 * @param reading - What the text says
 * @param document - The document it makes
 * @returns What the text says with that, which is the very same where no name is another
 */
function carryNames(said: ISheetSaid, reading: ISheetReading, document: IDocument): ISheetReading {
  const [before, after] = [matchPalettes(said.reading.palettes, said.document.palettes).filter(isDefined), matchPalettes(reading.palettes, document.palettes).filter(isDefined)];

  if (before.length === 0 || isSameSheetNames(before, after)) {
    return reading;
  }

  const changes = renameSheetColors(reading.source, parseSheet(reading.source).outline, before, after);

  return changes.length === 0 ? reading : readSheet(applySheetChanges(reading.source, changes));
}

/**
 * @description
 * Find what is selected with a caret or a selection of the text: the TextDraws of the rules it is in or goes over, and the group whose own line it is on
 * or that it goes over whole
 *
 * @param reading - What the text says
 * @param range - Where the caret or the selection is, or null when it is nowhere
 * @returns What is selected, or null where that is nothing, and what was selected stays so
 */
function findSelected(reading: ISheetReading, range: TNullable<Pick<ISheetTyping, "from" | "to">>): TNullable<ISelected> {
  if (range === null) {
    return null;
  }

  const { from, to } = range;
  const selection = findPicked(reading, from, to);
  const selectedGroups = selection.length > 0 && from === to ? [] : findPickedGroups(reading, from, to);

  return selection.length === 0 && selectedGroups.length === 0 ? null : { selection, selectedGroups };
}

/**
 * @description
 * Have what goes by another id since its name was typed over keep the id it had, as in a prefab, whose copies know what is in it by that.
 * The text is written with the id beside the name then, which gives another one.
 *
 * @param document - The document the text says
 * @param ids - The id each TextDraw and each group has there, by the one it had
 * @returns The document with the ids there were, but for one that something else has by now
 */
function keepIds(document: IDocument, ids: Iterable<readonly [before: string, after: string]>): IDocument {
  const taken = new Set([...document.textdraws, ...document.groups].map(({ id }) => id));
  const kept = new Map([...ids].filter(([before, after]) => before !== after && !taken.has(before)).map(([before, after]) => [after, before]));
  const settle = <T extends IGroup | ITextDraw>(member: T): T => ({ ...member, id: kept.get(member.id) ?? member.id, group: member.group === null ? null : kept.get(member.group) ?? member.group });

  return kept.size === 0 ? document : { ...document, textdraws: document.textdraws.map(settle), groups: document.groups.map(settle) };
}

/**
 * @description
 * Change the document to what was typed, once the text is taken as it stands. What the document has then and nobody typed is written beside that.
 *
 * @param document - The document
 * @param selected - What is selected with it
 */
function changeAsTyped(document: IDocument, selected: ISelected): void {
  const before = readPresent();

  typedAs = useSheetStore.getState().said?.document ?? null;
  markWritten(document);
  useDocumentStore.getState().change(SHEET_STEP, () => document, `sheet-${burst.count}`, selected.selection, selected.selectedGroups);

  // The two are the same, and there is nothing to write.
  if (readPresent() === typedAs) {
    typedAs = null;
  }

  lostColors = loseColors(lostColors, before.palettes, readPresent().palettes);
  noteTyped(before, readPresent());
}

/**
 * @description
 * Have what is made after something in a document that a text says go by what its TextDraws say there, in place of what it was made after: nothing was there before
 * that tells what was changed on it
 *
 * @param document - The document
 * @param isNew - Tells by the id of its group what came in whole, which is all of it unless it is given
 * @returns The document, in which every TextDraw is as the text says, but for a ring that said how full it was and has words by now
 */
function claim(document: IDocument, isNew?: (group: string) => boolean): IDocument {
  return claimCopies(claimPieces(document, isNew), isNew);
}

/**
 * @description
 * Make the document what the text says, as a step of its history. The TextDraws of the rules the caret is in are selected with it, or the group
 * whose own line it is on, or else what is selected stays so, under the ids it has now. What is new starts shown and unlocked. What goes by another id
 * since its name was typed over keeps what the editor keeps beside it, and so does what comes back as it was when the text lost it.
 *
 * @param said - What the text said before, and its document
 * @param typed - What the text says
 */
function apply(said: ISheetSaid, typed: ISheetReading): void {
  const { selectedGroups, selection } = useDocumentStore.getState();
  const [made, places] = toDocument(typed, said.document.name, said, said.document.palettes, { lost: lostColors, isPrefab: isPrefab(), isTypedOver: isTypedOver(said, typed.source) });
  const reading = carryNames(said, typed, made);
  const [document, pairs] = reading === typed ? [made, places] : toDocument(reading, said.document.name, said, made.palettes, { lost: lostColors, isPrefab: isPrefab() });
  const known = listIds(said.document);
  const renamed = new Map<string, string>();
  const fresh: Array<string> = [];

  for (const [index, textdraw] of document.textdraws.entries()) {
    const before = said.document.textdraws[pairs[index] ?? -1]?.id;
    const old = lost.get(textdraw.id);

    if (before !== undefined) {
      renamed.set(before, textdraw.id);
    }
    else if (!known.has(textdraw.id) && (old === undefined || old.name !== textdraw.name || !isAlike(old, textdraw))) {
      fresh.push(textdraw.id);
    }
  }

  if (reading !== typed) {
    moveBurst(typed.source, reading.source);
  }

  document.textdraws.forEach(({ id }) => lost.delete(id));
  said.document.textdraws.filter(({ id }) => !renamed.has(id)).forEach(textdraw => lost.set(textdraw.id, textdraw));

  const picked = findSelected(reading, typing);

  const groups = new Map([...pairGroups(said.document, document, pairs)].map(([after, before]) => [before, after]));
  const standing = new Set([...groups].flat());
  // What something ready-made says that was there is held against what it said before. What came in whole, as the answer of a chat does, has only what it says itself.
  const isNew = (group: string): boolean => !standing.has(group);

  resting = giveUp(resting);
  stopShowing();
  job = null;
  forgetTraces(fresh);
  carryTraces(renamed);
  carryOpen(groups);
  if (useProjectStore.getState().prefab !== null) {
    const next = keepIds(document, [...renamed, ...groups]);

    if (next !== document) {
      // What the caret is in is found by the ids the text gives, and is selected by those there are.
      const there = new Set([...next.textdraws, ...next.groups].map(({ id }) => id));
      const back = new Map([...renamed, ...groups].map(([before, after]) => [after, before]));
      const settle = (ids: ReadonlyArray<string>): Array<string> => ids.map(id => there.has(id) ? id : back.get(id) ?? id);

      take({ reading, document }, reading);
      changeAsTyped(claim(withVersionsOf(said.document, next, new Map([...groups.keys()].map(id => [id, id]))), isNew), { selection: settle(picked?.selection ?? selection), selectedGroups: settle(picked?.selectedGroups ?? selectedGroups) });

      return;
    }
  }

  // A text can say what no document has, as that two rules are the same part of a copy: it is written then what the document has.
  take({ reading, document: isSaid(reading, document) ? document : { ...document, textdraws: reading.textdraws } }, reading);

  changeAsTyped(claim(withVersionsOf(said.document, document, groups), isNew), picked ?? { selection: selection.map(id => renamed.get(id) ?? id), selectedGroups: selectedGroups.flatMap(id => groups.get(id) ?? []) });
}

/**
 * @description
 * Take what was typed a while ago, and tell the browser of the palettes the caret has left meanwhile
 *
 * @param said - What the text said before, and its document
 * @param typed - What the text says
 */
function applyLate(said: ISheetSaid, typed: ISheetReading): void {
  apply(said, typed);

  if (wentTo !== null) {
    shareLeft(wentTo);
  }
}

/**
 * @description
 * Take what was typed once the typing has rested. A long text is read then, and may turn out to be half typed.
 */
function onRest(): void {
  const { draft, hold, said } = useSheetStore.getState();

  resting = null;

  if (draft === null || said === null) {
    return;
  }

  const reading = draft.reading ?? readSheet(draft.source);

  if (typing !== null && isWaitingForCaret(said, { source: draft.source, reading }, typing.to)) {
    hold({ source: draft.source, reading });
  }
  else if (draft.reading === null && isHalfTyped(said.reading, reading)) {
    hold({ source: draft.source, reading });
    resting = setTimeout(onRest, SHEET_SETTLE - SHEET_REST);
  }
  else {
    applyLate(said, reading);
  }
}

/**
 * @description
 * Take what was typed once the letters show. What is typed until then is taken along.
 */
function applySoon(): void {
  showing ??= requestAnimationFrame(() => {
    // The frame the letters show in is painted after this, and the document changes after that.
    setTimeout(() => {
      const { draft, said } = useSheetStore.getState();
      const isWaiting = showing !== null && draft?.reading != null && said !== null;

      showing = null;

      if (isWaiting && !isHalfTyped(said.reading, draft.reading)) {
        applyLate(said, draft.reading);
      }
    }, 0);
  });
}

/**
 * @description
 * Tell which step of the history something typed is of: the one before it, when it goes on right there and at once, or a new one
 *
 * @param change - What was replaced
 * @param how - How it was typed
 */
function countStep(change: ISheetChange, how: ISheetTyping): void {
  const now = performance.now();
  const end = change.start + change.text.length;
  const isNear = change.start <= burst.end + 1 && change.end >= burst.start - 1;
  const isSame = how.key === burst.key && (how.key !== null || (how.joins && now - burst.time < SHEET_PAUSE && isNear));

  burst = isSame
    ? { ...burst, time: now, start: Math.min(burst.start, change.start), end: Math.max(end, burst.end + change.text.length - (change.end - change.start)) }
    : { count: burst.count + 1, key: how.key, time: how.joins || how.key !== null ? now : Number.NEGATIVE_INFINITY, start: change.start, end };
}

/**
 * @description
 * Take what the user typed in the text. It is read with as little of the text as tells what it means and becomes the document at once.
 * Where only all of a long text tells it is read once the typing rests, and what a half-typed text lost is let go of later still.
 *
 * @param source - The text as it is now
 * @param change - What was replaced in it
 * @param how - How it was typed
 */
export function typeSheet(source: string, change: ISheetChange, how: ISheetTyping): void {
  const { draft, hold, said, take: settle, typed } = useSheetStore.getState();

  if (said === null) {
    return;
  }

  countStep(change, how);
  typing = how;
  wentTo = null;
  resting = giveUp(resting);

  if (source === said.reading.source) {
    settle(said, typed);

    return;
  }

  // A text that was not read yet cannot be read on from, but what was typed since the one that was can be all of what changed.
  const base = draft === null ? said.reading : draft.reading ?? said.reading;
  const whole = draft?.reading === null ? findChange(base.source, source) ?? change : change;
  const reading = rereadSheet(base, source, whole) ?? (source.length <= SHEET_LONG ? readSheet(source) : null);

  if (reading !== null && isWaitingForCaret(said, { source, reading }, how.to)) {
    stopShowing();
    hold({ source, reading });

    return;
  }

  const isWhole = reading !== null && !isHalfTyped(said.reading, reading);

  if (isWhole && reading.rules.length < SHEET_MANY) {
    apply(said, reading);

    return;
  }

  hold({ source, reading });

  if (isWhole) {
    applySoon();

    return;
  }

  resting = setTimeout(onRest, reading === null ? SHEET_REST : SHEET_SETTLE);
}

/**
 * @description
 * Tell the browser what was typed in the palettes a caret is not in, or not anymore. A color that is picked for the line of one is typed there
 * without the caret, wherever that is. What is yet to be taken is told once it is.
 *
 * @param place - Where the caret is
 */
export function shareLeft(place: number): void {
  const { draft, said } = useSheetStore.getState();

  wentTo = draft === null ? null : place;

  if (draft !== null || said === null) {
    return;
  }

  const matched = matchPalettes(said.reading.palettes, said.document.palettes);

  shareTyped(readPresent(), said.reading.palettes.flatMap(({ end, start }, index) => start <= place && place <= end ? matched[index]?.id ?? [] : []));
}

/**
 * @description
 * Select the TextDraws of the rules a caret or a selection of the text is in, or the group whose own line it is on. Elsewhere what is selected stays so.
 * What is typed after the caret went somewhere is a step of its own. What was typed in a line that waits for the caret to leave it is taken first,
 * and the browser hears of what was typed in a palette the caret is not in anymore.
 *
 * @param from - Where the selection starts, which is where it ends for a caret
 * @param to - Where it ends
 */
export function pickFromSheet(from: number, to: number): void {
  const { draft: waiting, said: last } = useSheetStore.getState();

  if (waiting !== null && last !== null && typing !== null && isWaitingForCaret(last, waiting, typing.to) && !isWaitingForCaret(last, waiting, to)) {
    settleSheet();
  }

  shareLeft(to);

  const { draft, said } = useSheetStore.getState();
  const picked = draft !== null || said === null ? null : findSelected(said.reading, { from, to });

  burst = { ...burst, time: Number.NEGATIVE_INFINITY };

  if (picked !== null) {
    useDocumentStore.getState().select(picked.selection, picked.selectedGroups);
  }
}

/**
 * @description
 * Have the text and the document say the same now: take what was typed, or write what is left to write
 *
 * @param typed - Whether what was typed and still waits is taken too. It is left to wait where a half-typed line is not to be cut short.
 */
export function settleSheet(typed: boolean = true): void {
  const { draft, said } = useSheetStore.getState();

  if (draft !== null && said !== null && said.document === readPresent()) {
    if (typed) {
      apply(said, draft.reading ?? readSheet(draft.source));
    }

    return;
  }

  follow(Number.POSITIVE_INFINITY);
}

/**
 * @description
 * Take all that was typed, and tell the browser what was typed in its palettes, as the field loses the focus or the project is left
 */
export function leaveSheet(): void {
  if (useSheetStore.getState().draft !== null) {
    settleSheet();
  }

  shareTyped(readPresent());
}

/**
 * @description
 * Have the text say the document the way settleSheet does, but a slice at a time, so that neither the canvas nor the keys wait for it.
 * What was typed and still waits is left to wait. While a drag goes on there is no end to what is to be written, and it is waited out.
 * Whoever asks for the text at once meanwhile, as leaving the window does, has all of it written then, and this is over with that.
 *
 * @returns A promise that settles once the text says the document, or has something typed in it that waits
 */
export async function settleSheetSoon(): Promise<void> {
  if (useSheetStore.getState().said?.document === readPresent()) {
    return;
  }

  return new Promise((resolve) => {
    waiting = [...waiting, resolve];

    slicing ??= setTimeout(followSoon, 0);
  });
}

/**
 * @description
 * Check if the user typed any of the text, in the document as it is now or in one an undo or a redo goes to.
 * A text with nothing of the user's is printed again whenever it is asked for.
 *
 * @param work - What the window has of the project the text is of, which is the one being edited unless given
 * @returns True if some of it is the user's, false otherwise
 */
export function isTyped(work: ITabWork = readWork()): boolean {
  const { future, past, present } = work.document.history;
  const { draft, typed } = work.sheet;

  return draft !== null || typed !== null || [...past, present, ...future].some(({ state }) => (texts.get(state)?.typed ?? null) !== null);
}

/**
 * @description
 * Write what the document of a project whose tab is not on has and its text does not say into the text, a TextDraw at a time.
 * The text is the document's from then on, for when the tab is on again.
 *
 * @param aside - What the window has of the project
 * @returns The text and what of it is the user's, or null when the project has none
 */
function* writeAside(aside: ITabWork): Generator<void, TNullable<IKeptText>> {
  const { history: { present: { state } }, selection } = aside.document;
  const { said, typed } = aside.sheet;
  const known = texts.get(state);

  if (known !== undefined || said === null) {
    return known ?? null;
  }

  const written = yield* writeSteps(said.reading, said.document, state, typed, new Set(selection));
  const text = { source: written.reading.source, typed: written.typed?.source ?? null };

  texts.set(state, text);

  return text;
}

/**
 * @description
 * Read the text to keep with a project whose tab is not on, with everything in it that was done on the canvas
 *
 * @param aside - What the window has of the project
 * @returns The text, or null when none of it is the user's
 */
export function readTextAside(aside: ITabWork): TNullable<string> {
  const text = drain(writeAside(aside));

  return text === null || text.typed === null ? null : text.source;
}

/**
 * @description
 * Have the text of a project whose tab is not on say its document, a slice at a time, so that the one that is on never waits for it
 *
 * @param aside - What the window has of the project
 * @returns A promise that settles once the text does
 */
export async function settleTextAside(aside: ITabWork): Promise<void> {
  const steps = writeAside(aside);
  let isWritten = false;

  while (!isWritten) {
    const deadline = performance.now() + SHEET_SLICE;

    do {
      isWritten = steps.next().done === true;
    } while (!isWritten && performance.now() < deadline);

    if (!isWritten) {
      await wait(0);
    }
  }
}

/**
 * @description
 * Bring the text a project was kept with to what its document is by now, with everything in it that is the user's, for one that is open nowhere
 *
 * @param source - The text
 * @param document - The document
 * @returns The text, or null when none of it is the user's
 */
export function bringText(source: string, document: IDocument): TNullable<string> {
  const said = readSheet(source);
  const { reading, typed } = drain(writeSteps(said, toDocument(said, document.name, null, document.palettes, { isPrefab: document.settings !== undefined })[0], document, said));

  return typed === null ? null : reading.source;
}

/**
 * @description
 * Read the text of the document as it is now to hand it out, with what was typed in it and what was done on the canvas. A document that has none is printed.
 * A copy of a prefab that is as that is now says so in it, whatever version it was left in.
 *
 * @returns The text
 */
export function readText(): string {
  if (useSheetStore.getState().said === null && useSheetStore.getState().kept === null) {
    return printText(withNewestVersions(readPresent()));
  }

  settleSheet();

  const { said, typed } = useSheetStore.getState();

  if (said === null) {
    return "";
  }

  const handed = withNewestVersions(said.document);

  return handed === said.document ? said.reading.source : drain(writeSteps(said.reading, said.document, handed, typed)).reading.source;
}

/**
 * @description
 * Make the document a text of a file says
 *
 * @param source - The text
 * @param name - What the document is called unless the text names it
 * @returns The document, or null when the text has errors and nothing in it can be read
 */
export function readDocument(source: string, name: string): TNullable<IDocument> {
  const reading = readSheet(source);

  return reading.rules.length === 0 && reading.faults.some(fault => fault.severity === ESeverity.ERROR) ? null : claim(toDocument(reading, name)[0]);
}

/**
 * @description
 * Check if a text says things of TextDraws. A style sheet and most code have names with braces after them too, which would come out
 * as TextDraws of which nothing is said. So most of what a text says has to be something a TextDraw has, with a value it can have.
 *
 * @param source - The text
 * @returns True if it does, false when it is a text of another kind
 */
function isOfTextDraws(source: string): boolean {
  const { groups, rules } = parseSheet(source).outline;
  const said = [...groups, ...rules].flatMap<ISheetDeclaration>(({ declarations }) => declarations);
  const read = said.filter(({ property, values }) => property !== null && values.length > 0 && values.every(({ value }) => value !== null));

  return read.length > said.length / 2;
}

/**
 * @description
 * Write out what comes ready-made in a text from elsewhere that only says what it is, as an AI chat writes it: the editor has all the TextDraws of it in the text
 *
 * @param source - The text
 * @returns The text with those
 */
export function writeWhole(source: string): string {
  return unfoldSheet(source);
}

/**
 * @description
 * Read the TextDraws of a text that was copied, which may be of any kind, or the palettes of one that has nothing else. The document and its own text stay as they are.
 *
 * @param source - The text
 * @returns What was read, or null when it makes no TextDraw and has no palette, or is a text of another kind
 */
export function readCopied(source: string): TNullable<IReadSheet> {
  const isScreen = isOfTextDraws(source);

  if (!isScreen && parseSheet(source).outline.palettes.length === 0) {
    return null;
  }

  const reading = readSheet(source);
  const { groups, palettes, textdraws } = claim(toDocument(reading, "")[0]);
  const isPartial = reading.faults.some(fault => fault.severity === ESeverity.ERROR);

  if (textdraws.length > 0) {
    return isScreen ? { name: reading.name, groups, palettes, textdraws, isPartial } : null;
  }

  // Of a palette with something wrong in it there has to be a color left. One that has none is an empty one.
  const whole = isPartial ? palettes.filter(({ colors }) => colors.length > 0) : palettes;

  return whole.length === 0 ? null : { name: reading.name, groups: [], palettes: whole, textdraws, isPartial };
}

/**
 * @description
 * Write a palette as text, as it stands in the text of a document
 *
 * @param palette - The palette
 * @returns The text, which ends with its last line
 */
export function printPalette(palette: IPalette): string {
  return `${printSheetPalette(palette).join("\n")}\n`;
}

/**
 * @description
 * Keep the text and the document one, for as long as the editor shows: write what is done to the document into the text while the panel shows it,
 * and begin with the text of each project that is opened. What was typed is taken before the window is hidden or left,
 * so that it is there to be kept.
 *
 * @returns Stops the watching, and gives up on what waits
 */
export function watchSheet(): () => void {
  /**
   * @description
   * Begin with a text where one is asked for: the panel shows it, or the project was kept with it
   */
  const begin = (): void => {
    const { kept, said } = useSheetStore.getState();

    if (said === null && (kept !== null || isShown())) {
      start();
    }
  };

  /**
   * @description
   * Take what was typed as the window is hidden or left, or the text goes behind another tab
   */
  const onLeave = (): void => {
    leaveSheet();
  };

  const unsubscribes = [
    useDocumentStore.subscribe((state, previous) => {
      if (state.history !== previous.history) {
        if (isTravel(state.history, previous.history)) {
          traveledTo = state.history.present.state;
        }

        begin();
        onDocument();
      }
    }),
    useSettingsStore.subscribe((state, previous) => {
      const [isOpen, wasOpen] = [state, previous].map(({ settings }) => !settings.panels[EPanel.SHEET].collapsed);
      const [shows, showed] = [state, previous].map(({ settings }) => isSheetShown(settings, ESheetTab.TEXT));

      if (shows && !showed) {
        followSoon();
      }
      else if (isOpen && showed && !shows) {
        // The text stays as it is behind the other tab, with what was typed in it taken: what the other tab shows goes by the document.
        onLeave();
      }
      else if (!isOpen && wasOpen && isTyped()) {
        settleSheet();
        shareTyped(readPresent());
      }
      else if (!isOpen && wasOpen) {
        useSheetStore.getState().open(null);
      }
    }),
  ];

  // What the typing took off the document is of that document, and so is the step the letters are of.
  const stopKeeping = keepWithTab("sheet", {
    read: () => ({ textdraws: new Map(lost), palettes: lostColors }),
    take: (kept) => {
      lost.clear();
      kept?.textdraws.forEach((textdraw, id) => lost.set(id, textdraw));
      lostColors = kept?.palettes ?? [];
      forgetTyped();
      resting = giveUp(resting);
      following = giveUp(following);
      stopShowing();
      job = null;
      typing = null;
      wentTo = null;
      told = null;
      misses = 0;
      burst = { ...burst, key: null, time: Number.NEGATIVE_INFINITY };
    },
  });

  // Heard before whoever keeps the project hears of it.
  window.addEventListener("pagehide", onLeave, true);
  document.addEventListener("visibilitychange", onLeave, true);
  begin();

  return () => {
    stopKeeping();
    unsubscribes.forEach(unsubscribe => unsubscribe());
    window.removeEventListener("pagehide", onLeave, true);
    document.removeEventListener("visibilitychange", onLeave, true);
    slicing = giveUp(slicing);
    following = giveUp(following);
    resting = giveUp(resting);
    stopShowing();
    tellWaiting();
    job = null;
    typing = null;
    misses = 0;
    burst = { ...burst, time: Number.NEGATIVE_INFINITY };
  };
}
