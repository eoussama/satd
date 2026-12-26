import type { TNullable } from "@eoussama/core";
import type { IPreviewCommand } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { IPicture } from "@satd/raster";

import type { IPreviewAnswer } from "../types/preview.type.ts";
import type { IGameState } from "../types/state/game-state.type.ts";
import type { IPreviewState } from "../types/state/preview-state.type.ts";
import type { TWork } from "./work.helper.ts";

import { isPreviewFont } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { usePreviewStore } from "../../state/preview.state.ts";
import { getGameClient } from "../game/client.helper.ts";
import { noteUnreadable } from "../game/unreadable.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getModelName, requestModelNames } from "../model/name.helper.ts";
import { keepWithTab } from "../tabs/keeper.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { toPreviewCommand, toPreviewKey } from "./command.helper.ts";
import { keepSoon } from "./keep.helper.ts";
import { offerWork, startWork } from "./work.helper.ts";



/*
 * How the model previews of the document come to their pictures.
 *
 * Each is rendered in the worker that holds the game, and comes back a moment later. While a rotation, the zoom or a color
 * is scrubbed the document changes faster than that, so nothing is ever put in line: when the worker is free, the preview
 * that is wanted most is asked for as it is by then. What was asked for a moment ago shows meanwhile, one step behind.
 * The TextDraws that are selected come first, and of those the one whose picture is the oldest,
 * so that several that are turned together keep up with each other.
 */

/**
 * @description
 * What a preview was last rendered as
 */
interface IHeld {

  /**
   * @description
   * The key of what was rendered
   */
  readonly key: string;

  /**
   * @description
   * How many previews had been rendered by then, which tells the oldest
   */
  readonly turn: number;
}

/**
 * @description
 * What the previews depended on when every picture was found to be what it should be
 */
interface ISettled {

  /**
   * @description
   * What is known of the game
   */
  readonly game: IGameState["game"];

  /**
   * @description
   * What was selected
   */
  readonly selection: ReadonlyArray<string>;

  /**
   * @description
   * The first preview that was selected, on the screen or not, or nothing when none was
   */
  readonly first: ITextDraw | undefined;

  /**
   * @description
   * What paints each preview that was shown
   */
  readonly previews: ReadonlyArray<IPreviewCommand>;
}

/**
 * @description
 * The pictures of the model previews the page holds, each under the id of its TextDraw, as a paint looks it up
 */
export const PREVIEWS = new Map<string, IPicture>();

/**
 * @description
 * What each preview was last rendered as, the ones that came to no picture included, by the id of its TextDraw
 */
const held = new Map<string, IHeld>();

/**
 * @description
 * What the previews depended on when nothing was left to render, or null once something may be
 */
let settled: TNullable<ISettled> = null;

/**
 * @description
 * How many previews were rendered so far
 */
let turns = 0;

/**
 * @description
 * A count that goes up each time what is held is let go of. An answer that was asked of the game as it was before,
 * or for a project that was left meanwhile, is dropped.
 */
let generation = 0;

/**
 * @description
 * A count that goes up each time the game's files are no longer the ones the pictures were rendered from
 */
let files = 0;

/**
 * @description
 * What the page holds of the previews of a project whose tab is not on
 */
interface IKeptPreviews {

  /**
   * @description
   * Which of the game's files they were rendered from
   */
  readonly files: number;

  /**
   * @description
   * What each preview was last rendered as
   */
  readonly held: ReadonlyMap<string, IHeld>;

  /**
   * @description
   * The pictures they came to
   */
  readonly pictures: ReadonlyMap<string, IPicture>;

  /**
   * @description
   * What there is to say of each
   */
  readonly notes: IPreviewState["notes"];
}

/**
 * @description
 * Find the first model preview that is selected, hidden as it may be: its properties show its model
 *
 * @returns The TextDraw, or nothing when no preview is selected
 */
function findFirstSelected(): ITextDraw | undefined {
  const { history, selection } = useDocumentStore.getState();
  const picked = new Set(selection);

  return picked.size === 0 ? undefined : history.present.state.textdraws.find(textdraw => picked.has(textdraw.id) && isPreviewFont(textdraw.font));
}

/**
 * @description
 * Check if two previews show the very same of a model
 *
 * @param one - What a preview shows, or nothing
 * @param other - What another shows
 * @returns True if neither was changed since the other was made of it, false otherwise
 */
function isSamePreview(one: Pick<ITextDraw, "preview" | "backgroundColor"> | undefined, other: Pick<ITextDraw, "preview" | "backgroundColor"> | undefined): boolean {
  return one?.preview === other?.preview && one?.backgroundColor === other?.backgroundColor;
}

/**
 * @description
 * Check if every picture still is what it was found to be, which is what it should be: the same previews are shown and the same is selected.
 * It is asked with every change of the document, and a drag of a thousand texts is a change with every move.
 * One that was only moved shows what it did: its picture is the same wherever it is.
 *
 * @returns True if there is nothing to look for, false otherwise
 */
function isSettled(): boolean {
  if (settled === null || settled.game !== useGameStore.getState().game || settled.selection !== useDocumentStore.getState().selection) {
    return false;
  }

  const { previews } = readScreenLayout();
  const { previews: last, first } = settled;

  return isSamePreview(findFirstSelected(), first)
    && previews.length === last.length
    && previews.every((command, index) => command.textdrawId === last[index]?.textdrawId && isSamePreview(command, last[index]));
}

/**
 * @description
 * List the model previews that are to have a picture now, the ones that are wanted most first: the ones that are selected,
 * and then the others that are on the screen. The first that is selected is among them when it is not on the screen too,
 * hidden as it may be: its properties show its model.
 *
 * @returns The command that paints each, none while nothing is known of the game
 */
function listWanted(): ReadonlyArray<IPreviewCommand> {
  if (useGameStore.getState().game === null) {
    return [];
  }

  const picked = new Set(useDocumentStore.getState().selection);
  const shown = readScreenLayout().previews;
  const first = findFirstSelected();
  const isOff = first !== undefined && !shown.some(command => command.textdrawId === first.id);

  return [
    ...isOff ? [toPreviewCommand(first)] : [],
    ...shown.filter(command => picked.has(command.textdrawId)),
    ...shown.filter(command => !picked.has(command.textdrawId)),
  ];
}

/**
 * @description
 * Take the picture of a preview, or that there is none, with what there is to say of it
 *
 * @param command - The command that paints the preview
 * @param answer - What rendering it came to
 */
function hold(command: IPreviewCommand, answer: IPreviewAnswer): void {
  const { textdrawId: id, preview: { model } } = command;

  held.set(id, { key: toPreviewKey(command), turn: ++turns });

  if (answer.picture === null) {
    PREVIEWS.delete(id);
  }
  else {
    PREVIEWS.set(id, answer.picture);
  }

  usePreviewStore.getState().note(id, { model, lack: answer.lack, reasons: answer.reasons });
  noteUnreadable(answer.unreadable ?? []);

  // What people have no name for is called by what the game calls it.
  if (getModelName(model) === null) {
    requestModelNames();
  }
}

/**
 * @description
 * Find what the preview of some TextDraw came to that is made of the very same as another
 *
 * @param key - The key of what the other is made of
 * @returns What it came to, or null when the page holds none
 */
function findHeld(key: string): TNullable<IPreviewAnswer> {
  const id = Array.from(held).find(([, other]) => other.key === key)?.[0];
  const note = id === undefined ? undefined : usePreviewStore.getState().notes.get(id);

  return id === undefined || note === undefined ? null : { picture: PREVIEWS.get(id) ?? null, lack: note.lack, reasons: note.reasons };
}

/**
 * @description
 * Take the picture of another TextDraw for a preview that is made of the very same, if there is one,
 * as there is when a TextDraw is copied
 *
 * @param command - The command that paints the preview
 * @returns True if there was one, false otherwise
 */
function takeTwin(command: IPreviewCommand): boolean {
  const twin = findHeld(toPreviewKey(command));

  if (twin === null) {
    return false;
  }

  hold(command, twin);

  return true;
}

/**
 * @description
 * Let go of the previews of TextDraws the document no longer has
 */
function prune(): void {
  const ids = new Set(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id));
  const gone = Array.from(held.keys()).filter(id => !ids.has(id));

  for (const id of gone) {
    held.delete(id);
    PREVIEWS.delete(id);
  }

  usePreviewStore.getState().forget(gone);
}

/**
 * @description
 * Ask the worker for a preview. One it fails at has no picture, and nothing to say of it.
 *
 * @param command - The command that paints the preview
 * @returns A promise that settles with what rendering it came to
 */
async function ask(command: IPreviewCommand): Promise<IPreviewAnswer> {
  return getGameClient().preview(command).catch((): IPreviewAnswer => ({ picture: null, lack: null, reasons: [] }));
}

/**
 * @description
 * Ask the worker for a preview and take what comes back, if it is still wanted by then. One that was only turned, zoomed
 * or painted meanwhile is: it shows until the next one is there. One of another model, or of a TextDraw that is gone, is not.
 *
 * @param command - The command that paints the preview
 * @returns A promise that settles once the preview was taken or dropped
 */
async function render(command: IPreviewCommand): Promise<void> {
  const asking = generation;
  const answer = await ask(command);
  const current = listWanted().find(other => other.textdrawId === command.textdrawId);

  if (asking === generation && current?.preview.model === command.preview.model) {
    hold(command, answer);
    useGameStore.getState().bump();
    keepSoon();
  }
}

/**
 * @description
 * Find the preview that is to be rendered next: of the ones whose picture is not what it should be,
 * one that is selected before any other, and of those the one that was rendered longest ago
 *
 * @returns What asks the worker for it, or null when every picture is what it should be
 */
function takePreview(): TNullable<TWork> {
  if (isSettled()) {
    return null;
  }

  const picked = new Set(useDocumentStore.getState().selection);
  let next: TNullable<{ readonly command: IPreviewCommand; readonly turn: number }> = null;
  let copied = false;

  for (const command of listWanted()) {
    const known = held.get(command.textdrawId);

    // The selected ones come first in the list, so once one of them waits none of the others is looked at.
    if (next !== null && !picked.has(command.textdrawId) && picked.has(next.command.textdrawId)) {
      break;
    }

    if (known?.key === toPreviewKey(command)) {
      continue;
    }

    if (takeTwin(command)) {
      copied = true;
    }
    else if (next === null || (known?.turn ?? 0) < next.turn) {
      next = { command, turn: known?.turn ?? 0 };
    }
  }

  if (copied) {
    // What is painted with textures is told once this is over: whoever is told may ask for work again.
    queueMicrotask(() => useGameStore.getState().bump());
  }

  if (next === null) {
    prune();
    settled = { game: useGameStore.getState().game, selection: useDocumentStore.getState().selection, first: findFirstSelected(), previews: readScreenLayout().previews };

    return null;
  }

  const { command } = next;

  settled = null;

  return async () => render(command);
}

offerWork(0, takePreview);

/**
 * @description
 * Hold the previews of the project that is gone to in place of those of the one before, whose TextDraws can go by the same ids.
 * One that came to less than a picture is rendered again, since more may be at hand of the game by now.
 *
 * @param kept - What was held of them as the project was left, or null when nothing was
 */
function takeKept(kept: TNullable<IKeptPreviews>): void {
  const known = kept?.files === files ? kept : null;

  generation++;
  settled = null;
  held.clear();
  PREVIEWS.clear();
  known?.pictures.forEach((picture, id) => PREVIEWS.set(id, picture));

  for (const [id, was] of known?.held ?? []) {
    const note = known?.notes.get(id);

    if (note?.lack === null && note.reasons.length === 0) {
      held.set(id, was);
    }
  }

  usePreviewStore.setState({ notes: known?.notes ?? new Map() });
}

/**
 * @description
 * Keep the picture of every model preview what it should be, with no component in between: whenever the document changes,
 * something else is selected, or something else is known of the game, whatever is no longer right is rendered again.
 * The pictures of a project go with its tab, and show at once as it is gone back to.
 *
 * @returns Stops the watching
 */
export function watchPreviews(): () => void {
  const unsubscribes = [
    useDocumentStore.subscribe(onceChanged(startWork)),
    useGameStore.subscribe(onceChanged(startWork)),
    keepWithTab<IKeptPreviews>("previews", {
      read: () => ({ files, held: new Map(held), pictures: new Map(PREVIEWS), notes: usePreviewStore.getState().notes }),
      take: takeKept,
    }),
  ];

  startWork();

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}

/**
 * @description
 * Read what some model previews come to, for what is painted elsewhere than on the stage. The page may hold a picture
 * that is one step behind, or none at all: whatever it does not hold just as it is asked for is rendered here, one after the other.
 * None of it is held, since the stage asks for what it shows by itself.
 *
 * @param commands - The commands that paint the previews
 * @param signal - Told when nobody waits for them anymore
 * @returns A promise that settles with what each came to, by the id of its TextDraw, or rejects once nobody waits
 */
export async function readPreviews(commands: ReadonlyArray<IPreviewCommand>, signal: AbortSignal): Promise<Map<string, IPreviewAnswer>> {
  const answers = new Map<string, IPreviewAnswer>();
  const found = new Map<string, IPreviewAnswer>();

  for (const command of commands) {
    const key = toPreviewKey(command);
    const answer = answers.get(key) ?? findHeld(key) ?? await ask(command);

    signal.throwIfAborted();
    answers.set(key, answer);
    found.set(command.textdrawId, answer);
  }

  return found;
}

/**
 * @description
 * Let go of every preview the page holds: the game's files are no longer the ones they were rendered from.
 * What the document needs is rendered again.
 */
export function resetPreviews(): void {
  files++;
  generation++;
  settled = null;
  PREVIEWS.clear();
  usePreviewStore.getState().forget(Array.from(held.keys()));
  held.clear();
}

/**
 * @description
 * Have the previews rendered again that something was wrong with, or that came to no picture, once more is at hand
 * of the game than there was. Those that are as they should be stay.
 *
 * @param models - The numbers of models whose previews are rendered again whatever they came to, none unless given
 */
export function retryPreviews(models: ReadonlyArray<number> = []): void {
  settled = null;

  for (const [id, note] of usePreviewStore.getState().notes) {
    if (note.lack !== null || note.reasons.length > 0 || models.includes(note.model)) {
      held.delete(id);
    }
  }
}
