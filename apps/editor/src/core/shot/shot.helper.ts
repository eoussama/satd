import type { TNullable } from "@eoussama/core";
import type { IGameProblem } from "@satd/game";
import type { IHudPicture } from "@satd/hud";
import type { IDisplayList, TCommand } from "@satd/layout";
import type { IDocument } from "@satd/model";
import type { ISkip } from "@satd/raster";
import type { IRect, ISize } from "@satd/viewport";

import type { IGameReport } from "../types/game.type.ts";
import type { IScreenLayout } from "../types/layout.type.ts";
import type { IPreviewAnswer } from "../types/preview.type.ts";
import type { IShot, IShotBackdrop, IShotInit } from "../types/shot.type.ts";

import { BUTTONS_PATH, EGamePart, FONT_DATA_PATH, FONT_SHEETS_PATH, getLibraryPath, getScreenNeeds, listPreviews, toPathKey } from "@satd/game";
import { ECommandKind } from "@satd/layout";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { readColor } from "../color/color.helper.ts";
import { PNG_FILE } from "../consts/file.const.ts";
import { HUD_OVER } from "../consts/hud.const.ts";
import { HUD_PART } from "../consts/part.const.ts";
import { getSelectionBounds } from "../document/selection.helper.ts";
import { EBackground } from "../enums/background.enum.ts";
import { getGameClient } from "../game/client.helper.ts";
import { createLayouter } from "../layout/layouter.helper.ts";
import { readPreviews } from "../preview/previews.helper.ts";
import { readStageTheme } from "../stage/theme.helper.ts";
import { toPaintedRect, toRect } from "../textdraw/bounds.helper.ts";
import { getScreenColor } from "../view/background.helper.ts";
import { paintInWorker } from "./client.helper.ts";



/**
 * @description
 * Tell how large the screen of a picture is
 *
 * @param scale - How many times larger than the canvas it is, or null for the target screen of the project
 * @param target - The target screen of the project, in pixels
 * @returns The size of the screen, in pixels
 */
export function getShotScreen(scale: TNullable<number>, target: ISize): ISize {
  return scale === null ? target : { width: CANVAS_WIDTH * scale, height: CANVAS_HEIGHT * scale };
}

/**
 * @description
 * Tell which pixels of the screen some TextDraws take: the ones the game paints for the rectangle they are framed by on the canvas,
 * as far as the screen goes
 *
 * @param around - The ids of the TextDraws
 * @param layout - The layout of the document on the screen of the picture
 * @param document - The document, the one that is being edited unless given
 * @returns The rectangle, in whole pixels, or null when nothing of them is on the screen
 */
export function findCrop(around: ReadonlyArray<string>, layout: IScreenLayout, document: IDocument = useDocumentStore.getState().history.present.state): TNullable<IRect> {
  const bounds = getSelectionBounds(around, document, layout);

  if (bounds === null) {
    return null;
  }

  const painted = toPaintedRect(bounds);
  const [left, top] = [Math.max(painted.x, 0), Math.max(painted.y, 0)];
  const width = Math.min(painted.x + painted.width, layout.screen.width) - left;
  const height = Math.min(painted.y + painted.height, layout.screen.height) - top;

  return width > 0 && height > 0 ? { x: left, y: top, width, height } : null;
}

/**
 * @description
 * Tell what the project shows behind its TextDraws, for the picture to be painted on.
 * A picture is copied, since what is handed to the worker is gone from the page. A project that is laid over a picture this browser
 * does not have is over black, as it is on the stage.
 *
 * @returns A promise that settles with what lies behind the TextDraws
 */
async function readBackdrop(): Promise<IShotBackdrop> {
  const { background } = useViewStore.getState();
  const { picture } = usePictureStore.getState();
  const { checkerLight, checkerDark } = readStageTheme();
  const [[, light], [, dark]] = [readColor(checkerLight), readColor(checkerDark)];

  return {
    kind: background.kind,
    // What starts with nothing under the TextDraws is over black where it shows nothing itself.
    color: getScreenColor(background) || getScreenColor({ ...background, kind: EBackground.BLACK }),
    squares: [light ?? 0, dark ?? 0],
    image: background.kind === EBackground.PICTURE && picture !== null ? await createImageBitmap(picture.image as ImageBitmapSource) : null,
    isCover: picture?.isCover === true,
  };
}

/**
 * @description
 * Paint what shows of the HUD of the game and of SA-MP for a picture, at the size of its screen
 *
 * @param screen - The screen of the picture, in pixels
 * @returns A promise that settles with the pictures of its parts, or rejects with why there are none
 */
async function readHud(screen: ISize): Promise<ReadonlyArray<IHudPicture>> {
  const [error, painter] = await HUD_PART.load();

  if (error !== null) {
    throw error;
  }

  return painter.paintHud(useSettingsStore.getState().settings.hud, screen, await painter.getHudKit());
}

/**
 * @description
 * Tell which file of the game a thing the game paints takes its texture from
 *
 * @param command - What the game paints
 * @returns The path of the file from the game's folder, or null for what is painted from no file
 */
function toTexturePath(command: TCommand): TNullable<string> {
  switch (command.kind) {
    case ECommandKind.GLYPH:
      return FONT_SHEETS_PATH;

    case ECommandKind.SPRITE:
      return getLibraryPath(command.name.library);

    case ECommandKind.BUTTON:
      return BUTTONS_PATH;

    default:
      return null;
  }
}

/**
 * @description
 * Check if something the game paints is in the part of the screen a picture is of
 *
 * @param command - What the game paints
 * @param crop - The part of the screen, in pixels
 * @returns True if some of it is, false otherwise
 */
function isInside(command: TCommand, crop: IRect): boolean {
  const { x, y, width, height } = toRect(command.rectangle);

  return x < crop.x + crop.width && y < crop.y + crop.height && x + width > crop.x && y + height > crop.y;
}

/**
 * @description
 * Say what a player would see and a picture does not have as they would, for want of a file of the game or of a picture of a model.
 * What is wrong with a file is said in the words of the game package, and what is wrong with a model as its preview says it.
 * Only what is in the picture counts.
 *
 * @param list - What the game paints
 * @param crop - The part of the screen the picture is of, in pixels
 * @param skipped - What of it was not painted
 * @param problems - Why textures could not be read
 * @param previews - What each model preview came to, by the id of its TextDraw
 * @param game - What is known of the user's game
 * @returns What there is to say, a sentence or two for each thing, each once
 */
export function describeMissing(list: IDisplayList, crop: IRect, skipped: ReadonlyArray<ISkip>, problems: ReadonlyArray<IGameProblem>, previews: ReadonlyMap<string, IPreviewAnswer>, game: IGameReport): Array<string> {
  const left = skipped.flatMap(({ index }) => list.commands.slice(index, index + 1)).filter(command => isInside(command, crop));
  const reasons = listPreviews(list).filter(command => isInside(command, crop)).flatMap(command => previews.get(command.textdrawId)?.reasons ?? []);
  const untold = new Set(left.filter(command => command.kind === ECommandKind.PREVIEW).map(command => command.textdrawId).filter(id => (previews.get(id)?.reasons.length ?? 0) === 0));
  const files = new Set(left.map(toTexturePath).filter(path => path !== null).map(toPathKey));
  const widths = game.parts.find(part => part.part === EGamePart.FONT_DATA)?.message ?? game.problems.find(problem => problem.path === FONT_DATA_PATH)?.message ?? null;

  return [...new Set([
    ...(game.data === null && widths !== null && list.commands.some(command => command.kind === ECommandKind.GLYPH && isInside(command, crop)) ? [widths] : []),
    ...problems.filter(problem => problem.path !== null && files.has(toPathKey(problem.path))).map(problem => problem.message),
    ...reasons,
    ...(untold.size === 0 ? [] : [untold.size === 1 ? "A model preview is left out. The editor has no picture of its model." : `${untold.size} model previews are left out. The editor has no picture of their models.`]),
  ])];
}

/**
 * @description
 * Take a picture of the game's screen as the game would draw it, from the files of the user's game: of the document as it is now,
 * without what is hidden in the editor, or of all of another one. A screen of another size than the target screen is laid out anew at that size, and painted
 * pixel for pixel: nothing is scaled, as the game scales nothing either. The painting is done in a worker.
 *
 * @param init - The size of the screen, what of it the picture is of, and whether it has what lies behind the TextDraws and what shows of the HUD
 * @param signal - Told when the picture is no longer wanted
 * @returns A promise that settles with the picture, or rejects with why there is none
 */
export async function takeShot(init: IShotInit, signal: AbortSignal): Promise<IShot> {
  const { history, hidden } = useDocumentStore.getState();
  const { document = history.present.state } = init;
  const { data, game } = useGameStore.getState();
  const screen = getShotScreen(init.scale, useViewStore.getState().screen);

  if (game === null) {
    throw new Error("The editor knows no files of your game to paint with.");
  }

  const layout = createLayouter().layout(document.textdraws, init.document === undefined ? hidden : new Set(), data, screen);
  const crop = init.around === null ? { x: 0, y: 0, ...screen } : findCrop(init.around, layout, document);

  if (crop === null) {
    throw new Error("Nothing of what is selected is on the screen.");
  }

  const [textures, answers, backdrop, hud] = await Promise.all([
    getGameClient().textures(getScreenNeeds(layout.list)),
    readPreviews(listPreviews(layout.list), signal),
    init.background ? readBackdrop() : null,
    init.hud ? readHud(screen) : [],
  ]);
  const previews = Array.from(answers).flatMap(([id, { picture }]) => picture === null ? [] : [[id, picture] as const]);
  const { png, skipped } = await paintInWorker({ list: layout.list, screen, crop, textures, previews, backdrop, under: hud.filter(({ part }) => !HUD_OVER.has(part)), over: hud.filter(({ part }) => HUD_OVER.has(part)) }, signal);

  return {
    file: new Blob([png], { type: PNG_FILE.mime }),
    size: { width: crop.width, height: crop.height },
    notes: describeMissing(layout.list, crop, skipped, textures.problems, answers, game),
  };
}
