import type { TNullable } from "@eoussama/core";
import type { IDisplayList, IPreviewCommand } from "@satd/layout";
import type { IGameState, IPreviewIssue } from "@satd/preview";
import type { IPicture } from "@satd/raster";

import type { IGameCache, IGameFolder, IGamePreview, IGameProblem, ILoadedPreview, ILoadedPreviews } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { ECommandKind, getRuns } from "@satd/layout";
import { DEFAULT_GAME_STATE, EPreviewKind, renderPreview } from "@satd/preview";

import { EMPTY_GAME_CACHE, MAX_KEPT_PREVIEWS } from "../consts/index.ts";
import { loadModel } from "./model.helper.ts";



/**
 * @description
 * What the previews of a screen use of what is kept, which no limit takes away from them
 */
interface IInUse {

  /**
   * @description
   * The model numbers the previews ask for
   */
  readonly models: ReadonlySet<number>;

  /**
   * @description
   * The keys of the previews
   */
  readonly previews: ReadonlySet<string>;
}

/**
 * @description
 * Tell whether a preview leaves the colors of a vehicle to the game, which it does when either of the two is not set
 *
 * @param command - The command that paints the preview
 * @returns True if it does, false otherwise
 */
function isUnpainted(command: IPreviewCommand): boolean {
  return command.preview.vehicleColors.includes(-1);
}

/**
 * @description
 * Give the key of a preview: everything its picture depends on, but the files of its model. Two TextDraws
 * whose previews have one key have one picture.
 *
 * @param command - The command that paints the preview
 * @param state - What the preview takes from the state of the game
 * @returns The key
 */
function toPreviewKey(command: IPreviewCommand, state: IGameState): string {
  const { preview: { model, rotation, zoom, vehicleColors }, backgroundColor } = command;
  const lights = [state.ambient, state.entityAmbient].flatMap(({ red, green, blue }) => [red, green, blue]);

  return [model, rotation.x, rotation.y, rotation.z, zoom, ...vehicleColors, backgroundColor, ...lights, state.sun, state.night].join(" ");
}

/**
 * @description
 * Tell what a number of previews use of what is kept
 *
 * @param commands - The commands that paint them
 * @param state - What the previews take from the state of the game
 * @returns The models and the previews they use
 */
function toInUse(commands: ReadonlyArray<IPreviewCommand>, state: IGameState): IInUse {
  return { models: new Set(commands.map(({ preview }) => preview.model)), previews: new Set(commands.map(command => toPreviewKey(command, state))) };
}

/**
 * @description
 * List the model previews of a screen, for a caller that renders them one at a time
 *
 * @param list - The display list of the screen
 * @returns The commands that paint a preview, in the order of the list
 */
export function listPreviews(list: IDisplayList): ReadonlyArray<IPreviewCommand> {
  return getRuns(list).filter(run => run.kind === ECommandKind.PREVIEW);
}

/**
 * @description
 * Keep a preview that was rendered, and let go of the oldest ones beyond the limit
 *
 * @param cache - What was read of the game
 * @param key - The key of the preview
 * @param preview - The preview
 * @param inUse - The keys of the previews that are kept whatever the limit
 * @returns What was read of the game, with the preview
 */
function keepPreview(cache: IGameCache, key: string, preview: IGamePreview, inUse: ReadonlySet<string>): IGameCache {
  const others = Array.from(cache.models.previews);
  const surplus = new Set(others.map(([other]) => other).filter(other => !inUse.has(other)).slice(0, Math.max(others.length + 1 - MAX_KEPT_PREVIEWS, 0)));

  return { ...cache, models: { ...cache.models, previews: new Map([...others.filter(([other]) => !surplus.has(other)), [key, preview]]) } };
}

/**
 * @description
 * Render one preview, or take it from what was rendered before
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param command - The command that paints the preview
 * @param cache - What was read of the game before
 * @param state - What the preview takes from the state of the game
 * @param inUse - What the previews that are rendered with it use, which is kept whatever the limit
 * @returns The picture, what kept it from being what the client renders, and what has been read of the game
 */
async function takePreview(folder: TNullable<IGameFolder>, command: IPreviewCommand, cache: IGameCache, state: IGameState, inUse: IInUse): Promise<ILoadedPreview> {
  const { model: number } = command.preview;
  const { model, cache: read, problems } = await loadModel(folder, number, cache, inUse.models);
  const { subject, source, paintProblems } = model;
  const reasons = isUnpainted(command) ? [...problems, ...paintProblems] : problems;
  const key = toPreviewKey(command, state);
  const kept = read.models.previews.get(key);

  if (isDefined(kept)) {
    return { picture: kept.picture, issues: kept.issues, cache: read, problems: reasons };
  }

  const { picture, issues } = renderPreview(command, subject, source, state);
  // With no model file the client has the background alone. Here the picture is left out, for the reader to say so.
  const shown = subject.kind !== EPreviewKind.NONE && isNil(source) ? null : picture;
  const preview: IGamePreview = { model: number, picture: shown, issues };

  return { picture: shown, issues, cache: keepPreview(read, key, preview, inUse.previews), problems: reasons };
}

/**
 * @description
 * Render the model preview of one TextDraw from the files of a game: what the client draws for its model number,
 * with everything the model is made from read where the game takes it, and no more of an archive than that.
 * A model is read once, and a preview is rendered once: the same one comes back until its model, its rotation, its zoom,
 * its colors, its background color or the state of the game changes.
 * Rendering takes 10 to 35 thousandths of a second of the thread it is called on, so a caller with a page to draw goes through the previews
 * of a screen with this, with a break between two.
 * A number the client never renders has no picture, and neither has a model whose file could not be read:
 * the issues say which it is, and the problems say why.
 * See "What a preview needs" and "Budgets" in docs/assets.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param command - The command of the display list that paints the preview
 * @param cache - What was read of the game before, nothing when left out
 * @param state - What the preview takes from the state of the game, which is a clear midday when left out
 * @returns The picture, what kept it from being what the client renders, and what has been read of the game
 */
export async function loadPreview(folder: TNullable<IGameFolder>, command: IPreviewCommand, cache: IGameCache = EMPTY_GAME_CACHE, state: IGameState = DEFAULT_GAME_STATE): Promise<ILoadedPreview> {
  return takePreview(folder, command, cache, state, toInUse([command], state));
}

/**
 * @description
 * Render the model previews of several TextDraws, one after the other, each as loadPreview renders one.
 * The thread is not handed back in between.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param commands - The commands of the display list that paint them
 * @param cache - What was read of the game before, nothing when left out
 * @param state - What the previews take from the state of the game, which is a clear midday when left out
 * @returns The pictures, what kept them from being what the client renders, and what has been read of the game
 */
export async function loadPreviews(folder: TNullable<IGameFolder>, commands: ReadonlyArray<IPreviewCommand>, cache: IGameCache = EMPTY_GAME_CACHE, state: IGameState = DEFAULT_GAME_STATE): Promise<ILoadedPreviews> {
  const previews = new Map<string, IPicture>();
  const issues = new Map<string, ReadonlyArray<IPreviewIssue>>();
  const problems: Array<IGameProblem> = [];
  const inUse = toInUse(commands, state);
  let read = cache;

  for (const command of commands) {
    const loaded = await takePreview(folder, command, read, state, inUse);

    read = loaded.cache;
    problems.push(...loaded.problems);

    if (isDefined(loaded.picture)) {
      previews.set(command.textdrawId, loaded.picture);
    }

    if (loaded.issues.length > 0) {
      issues.set(command.textdrawId, loaded.issues);
    }
  }

  return { previews, issues, cache: read, problems };
}
