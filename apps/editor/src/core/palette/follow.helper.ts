import type { TNullable } from "@eoussama/core";
import type { IHistory } from "@satd/history";
import type { IDocument, IGroup, INamedColor, INamedPlace, IPalette, ITextDraw, TNamedColors } from "@satd/model";

import type { IPaletteChange } from "../types/palette.type.ts";

import { record } from "@satd/history";
import { EColorField, followAgain, getNamedColor, isSameNamed, isSamePalette, listNamed, readUsedPalettes, settleColors, withPalette } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ENGINE_PART } from "../consts/part.const.ts";
import { carryGuides, getGuides } from "../guide/keep.helper.ts";
import { toPrefab } from "../prefab/library.helper.ts";
import { readPrefabs } from "../prefab/known.helper.ts";
import { settleCopiesAside } from "../prefab/own.helper.ts";
import { readProject, writeProject } from "../storage/projects.helper.ts";
import { changeWork, findWork, listLoaded } from "../tabs/work.helper.ts";
import { holdProject, isHeld, releaseProject } from "../window/hold.helper.ts";
import { describePaletteStep } from "./describe.helper.ts";
import { settleKeptHover, settleOpenHover } from "./hover.helper.ts";
import { getLostColors, isLostNoted, setLostColors } from "./lost.helper.ts";
import { dropSpentPalettes } from "./settle.helper.ts";



/*
 * How the projects follow the palettes of the browser.
 *
 * Once a palette is another, each project this window has open that has it just as it was goes along, as one step of it. One that has other colors was left so
 * by somebody, as by an undo, and is left alone. So is a project that is closed: it says that the browser has other colors, and takes them when it is told to.
 * Each window does this for the projects it has. One on a tab that was not gone to since the window opened is open all the same: it goes along as it is read,
 * with all that it missed, as if it had been there. A prefab nobody has open is of the browser, as the palettes are, and goes along at once: the window in which
 * the palette was changed sees to it, and no other.
 *
 * While something is dragged on the canvas all of it waits, for the drag to go on over the document it began at.
 */

/**
 * @description
 * Something the projects are to follow
 */
interface IFollowed {

  /**
   * @description
   * What became of each palette
   */
  readonly changes: ReadonlyArray<IPaletteChange>;

  /**
   * @description
   * What the step is called
   */
  readonly label: string;

  /**
   * @description
   * The id of the project that has it already, or null when none has
   */
  readonly but: TNullable<string>;
}

/**
 * @description
 * What waits for a drag to be over, in the order it came
 */
let waiting: ReadonlyArray<IFollowed> = [];

/**
 * @description
 * What was lost in each project that went along, by its id. It stands beside the document too, and is looked up here for one that is read again,
 * as a prefab is that is opened or closed before the deletion of a color is undone.
 */
const lostIn = new Map<string, ReadonlyArray<INamedPlace>>();

/**
 * @description
 * What the projects have yet to follow whose tabs were not gone to since the window opened, by their ids, in the order it came
 */
const missed = new Map<string, ReadonlyArray<IFollowed>>();

/**
 * @description
 * What settles once the prefabs nobody has open were brought along, each change after the one before
 */
let turn: Promise<void> = Promise.resolve();

/**
 * @description
 * Tell where something stands in a document that has a color
 *
 * @param place - Where it is
 * @returns A text no other color of the document goes by
 */
function toKey(place: INamedPlace): string {
  return JSON.stringify([place.holder, place.field]);
}

/**
 * @description
 * Bring a document to what became of the palettes of the browser, as far as it has them as they were. What followed a color that is gone is free, and is noted,
 * and what is noted follows again once its color is back. That is the one time it does: what is another color by then was given one,
 * and is on its own from there on, and so is what is undone to where it was free.
 *
 * @param document - The document
 * @param changes - What became of each palette
 * @param beside - What follows one beside the document, as the hover color of the project does. Nothing does unless given.
 * @returns The document, which is the very one it was where nothing of it changes
 */
export function followPalettes(document: IDocument, changes: ReadonlyArray<IPaletteChange>, beside: TNullable<INamedColor> = null): IDocument {
  const isReturned = ({ color, named }: INamedPlace): boolean => changes.some(({ after }) => after !== null && getNamedColor([after], named) === color);
  const lost = getLostColors(document);
  const [returned, left] = [lost.filter(isReturned), lost.filter(place => !isReturned(place))];
  let palettes: ReadonlyArray<IPalette> = document.palettes;

  setLostColors(document, left);

  for (const { after, before } of changes) {
    const id = (after ?? before)?.id;
    const own = document.palettes.find(palette => palette.id === id);
    // A palette went from here with the last thing that followed it, and is back for that.
    const isWanted = own === undefined && after !== null && returned.some(({ named }) => named.palette === id);

    if (isWanted || (own !== undefined && before !== null && isSamePalette(own, before))) {
      palettes = after === null ? palettes.filter(palette => palette.id !== id) : withPalette(palettes, after);
    }
  }

  const again = palettes === document.palettes ? document : followAgain(settleColors(document, { ...document, palettes }), returned);
  const used = readUsedPalettes(again);
  // One that came back for something that is another color by now has nothing to stay for.
  const needed = again.palettes.filter(({ id }) => used.has(id) || document.palettes.some(palette => palette.id === id));

  if (needed.length === document.palettes.length && needed.every((palette, index) => palette === document.palettes[index])) {
    return document;
  }

  const kept = needed.length === again.palettes.length ? again : { ...again, palettes: needed };
  // What lies between two colors that something ready-made is set to follows neither, and is made anew of them.
  const next = dropSpentPalettes(document, settleCopiesAside(document, kept), undefined, beside);
  const followed = new Set(listNamed(next).map(toKey));
  const gone = new Map([...left, ...listNamed(document)].map(place => [toKey(place), place]));

  setLostColors(next, [...gone].filter(([key]) => !followed.has(key)).map(([, place]) => place));

  return next;
}

/**
 * @description
 * Check if two TextDraws are the same in everything, what their colors follow included, where one was made of the other with other colors
 *
 * @param first - A TextDraw
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
function isSameTextDraw(first: ITextDraw, second: ITextDraw): boolean {
  if (first === second) {
    return true;
  }

  const { named, ...values } = first;
  const { named: other, ...others } = second;

  return Object.values(EColorField).every(field => isSameNamed(named?.[field], other?.[field]))
    && Object.keys(values).length === Object.keys(others).length
    && (Object.keys(values) as Array<keyof typeof values>).every(key => values[key] === others[key]);
}

/**
 * @description
 * Check if two groups are the same in everything, what the colors one is set to follow included, where one was made of the other with other colors
 *
 * @param first - A group
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
function isSameGroup(first: IGroup, second: IGroup): boolean {
  // The order in which its links stand says nothing, and is another one for a color that follows again.
  const sort = (named: TNamedColors<string> = {}): ReadonlyArray<unknown> => Object.entries(named).toSorted(([one], [other]) => one < other ? -1 : 1);
  const write = (group: IGroup): string => JSON.stringify({ ...group, piece: { ...group.piece, named: sort(group.piece?.named) }, copy: { ...group.copy, named: sort(group.copy?.named) } });

  return first === second || write(first) === write(second);
}

/**
 * @description
 * Check if a document is as another one was before the palettes became others and others again. Which of them stands before which is not asked:
 * one that went and is back stands behind the others.
 *
 * @param document - The document
 * @param before - The other one
 * @returns True if everything in the two is the same, false otherwise
 */
function isBack(document: IDocument, before: IDocument): boolean {
  return document.name === before.name
    && document.groups.length === before.groups.length
    && document.groups.every((group, index) => isSameGroup(group, before.groups[index] ?? group))
    && JSON.stringify(document.settings) === JSON.stringify(before.settings)
    && getGuides(document) === getGuides(before)
    && document.palettes.length === before.palettes.length
    && document.palettes.every(palette => isSamePalette(palette, before.palettes.find(({ id }) => id === palette.id)))
    && document.textdraws.length === before.textdraws.length
    && document.textdraws.every((textdraw, index) => isSameTextDraw(textdraw, before.textdraws[index] ?? textdraw));
}

/**
 * @description
 * Bring the document of a history to what became of the palettes, as one step. Changes of a palette that follow one another with nothing done between them are one step
 * together, and none where the last of them brings back what there was before the first, as an undo does.
 *
 * @param history - The history
 * @param changes - What became of each palette
 * @param label - What the step is called
 * @param beside - What follows one beside the document, as the hover color of the project does. Nothing does unless given.
 * @returns The history, which is the very one it was where nothing of the document changes
 */
export function followInHistory(history: IHistory<IDocument>, changes: ReadonlyArray<IPaletteChange>, label: string, beside: TNullable<INamedColor> = null): IHistory<IDocument> {
  const { state } = history.present;
  const next = followPalettes(state, changes, beside);

  if (next === state) {
    return history;
  }

  carryGuides(state, next);

  const recorded = record(history, next, { label, mergeKey: `follow-${changes.map(({ after, before }) => (after ?? before)?.id).join()}` });
  const before = recorded.past.at(-1);

  if (recorded.past !== history.past || before === undefined || !isBack(next, before.state)) {
    return recorded;
  }

  setLostColors(before.state, getLostColors(next));

  return { ...recorded, past: recorded.past.slice(0, -1), present: before, mergeKey: null };
}

/**
 * @description
 * Note what was lost in a project once it went along, for when it is read again
 *
 * @param id - The id of the project
 * @param document - Its document, or undefined where the window has none
 */
function noteLost(id: string, document: IDocument | undefined): void {
  const places = document === undefined ? [] : getLostColors(document);

  if (places.length === 0) {
    lostIn.delete(id);
  }
  else {
    lostIn.set(id, places);
  }
}

/**
 * @description
 * Bring a project this window has open to what became of the palettes, whether its tab is on or not. One that another window has is for that window.
 *
 * @param id - The id of the project
 * @param changes - What became of each palette
 * @param label - What the step is called
 */
function followInProject(id: string, changes: ReadonlyArray<IPaletteChange>, label: string): void {
  if (findWork(id)?.project.away !== null) {
    return;
  }

  if (id === useProjectStore.getState().id) {
    const { history, take } = useDocumentStore.getState();

    take(followInHistory(history, changes, label, useViewStore.getState().hoverNamed));
  }
  else {
    changeWork(id, (work) => {
      const { history } = work.document;
      const next = followInHistory(history, changes, label, work.view.hoverNamed);

      return next === history
        ? work
        : { ...work, document: { ...work.document, history: next }, view: { ...work.view, ...settleOpenHover(id, { hoverColor: work.view.hoverColor, hoverNamed: work.view.hoverNamed }, next.present.state.palettes) } };
    });
  }

  noteLost(id, findWork(id)?.document.history.present.state);
}

/**
 * @description
 * Bring the text a prefab was kept with to its document. Whatever the user typed in it stays, such as a comment: a color of a palette changes often,
 * and nobody sees that it was changed there.
 *
 * @param sheet - The text, or null where it has none
 * @param document - The document
 * @returns A promise that settles with the text, or with null for one that is printed as the prefab is opened, as where what writes it cannot be loaded
 */
async function bringSheet(sheet: TNullable<string>, document: IDocument): Promise<TNullable<string>> {
  const [, engine] = sheet === null ? [null, null] : await ENGINE_PART.load();

  return sheet === null || engine === null ? null : engine.bringText(sheet, document);
}

/**
 * @description
 * Bring a prefab that nobody has open to what became of the palettes. One that another window has is for that window, and one that was opened here meanwhile
 * is a project like any other. It stays in the version it is in: its copies follow the palettes themselves.
 *
 * @param id - The id of the prefab
 * @param changes - What became of each palette
 * @param label - What the step is called where it is open by now
 * @returns A promise that settles once the browser has kept it
 */
async function followInPrefab(id: string, changes: ReadonlyArray<IPaletteChange>, label: string): Promise<void> {
  const wasHeld = isHeld(id);

  if (findWork(id) !== null) {
    followInProject(id, changes, label);

    return;
  }

  if (!await holdProject(id)) {
    return;
  }

  const [, kept] = await readProject(id);

  if (kept !== null) {
    const { document, editor } = kept.project;

    setLostColors(document, lostIn.get(id) ?? []);

    const next = followPalettes(document, changes, editor.hoverNamed);

    if (next !== document) {
      const project = { ...kept.project, document: next, editor: { ...settleKeptHover(editor, next.palettes), sheet: await bringSheet(editor.sheet ?? null, next) } };
      const [, summary] = await writeProject(id, project, Date.now(), kept.summary.updatedAt);
      const known = toPrefab(id, project);

      if (summary !== null && known !== null) {
        noteLost(id, next);
        // It is known at once, since the next change goes by what is in it.
        usePrefabStore.getState().put(known);
        useProjectStore.getState().keep(summary, null);
      }
    }
  }

  if (!wasHeld) {
    releaseProject(id);
  }
}

/**
 * @description
 * Have the projects follow what waited for a drag to be over, once it is
 */
export function followWaiting(): void {
  if (waiting.length === 0 || useDocumentStore.getState().history.gesture !== null) {
    return;
  }

  const followed = waiting;

  waiting = [];

  const ids = useTabsStore.getState().tabs.map(({ id }) => id);
  const unread = ids.filter(id => findWork(id) === null);

  // One whose tab was closed before it was gone to is left alone, as any other that is closed.
  Array.from(missed.keys()).filter(id => !ids.includes(id)).forEach(id => missed.delete(id));

  for (const { but, changes, label } of followed) {
    listLoaded().filter(id => id !== but).forEach(id => followInProject(id, changes, label));
  }

  unread.forEach(id => missed.set(id, [...missed.get(id) ?? [], ...followed]));
}

/**
 * @description
 * Have the project that is on follow what it missed while its tab was not read yet, and know again what was lost in it, right after it was gone to
 */
export function followMissed(): void {
  const { id } = useProjectStore.getState();
  const { state } = useDocumentStore.getState().history.present;
  const followed = missed.get(id) ?? [];

  missed.delete(id);

  if (!isLostNoted(state)) {
    setLostColors(state, lostIn.get(id) ?? []);
  }

  followed.forEach(({ changes, label }) => followInProject(id, changes, label));
}

/**
 * @description
 * Have every project this window has open follow what became of the palettes of the browser, after all that waits already.
 * While something is dragged on the canvas they wait for that.
 *
 * @param changes - What became of each palette
 * @param label - What the step is called, which is by what became of them unless given
 * @param but - The id of the project that has it already, or null when none has, which none does unless given
 */
export function followEverywhere(changes: ReadonlyArray<IPaletteChange>, label: string = describePaletteStep(changes), but: TNullable<string> = null): void {
  if (changes.length > 0) {
    waiting = [...waiting, { changes, label, but }];
  }

  followWaiting();
}

/**
 * @description
 * Have the prefabs that nobody has open follow what became of the palettes of the browser. It is for the window in which they were changed.
 *
 * @param changes - What became of each palette
 * @param label - What the step is called in one that is opened before it is its turn
 * @returns A promise that settles once the browser has kept each that does
 */
async function followInPrefabs(changes: ReadonlyArray<IPaletteChange>, label: string): Promise<void> {
  // One that is open now has followed as a project. One that is opened before its turn may have been read as it was.
  const open = new Set(listLoaded());
  const ids = new Set(changes.map(({ after, before }) => (after ?? before)?.id));
  const isMeant = (document: IDocument, id: string): boolean => document.palettes.some(palette => ids.has(palette.id)) || lostIn.get(id)?.some(({ named }) => ids.has(named.palette)) === true;

  const follow = async (): Promise<void> => {
    for (const { document, id } of readPrefabs().values()) {
      if (!open.has(id) && isMeant(document, id)) {
        await followInPrefab(id, changes, label);
      }
    }
  };

  // What went wrong with one change is no reason not to follow the next.
  turn = turn.then(follow, follow);

  return turn;
}

/**
 * @description
 * Have the browser take what became of palettes in the project that is on, and with that every other project that has them as they were.
 * What it is in the project is a step of that already, or none.
 *
 * @param changes - What became of each palette, each of which the browser has as it was before
 * @param label - What the step is called in the others
 */
export function spreadPalettes(changes: ReadonlyArray<IPaletteChange>, label: string): void {
  const { put } = usePaletteStore.getState();

  changes.forEach(({ after, before, index }) => put((after ?? before)?.id ?? "", after, index));
  followEverywhere(changes, label, useProjectStore.getState().id);
  void followInPrefabs(changes, label);
}
