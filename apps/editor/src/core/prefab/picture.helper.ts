import type { IDocument } from "@satd/model";
import type { IRect, ISize } from "@satd/viewport";

import type { IContentFrame } from "../types/frame.type.ts";
import type { IShotInit } from "../types/shot.type.ts";

import { CANVAS_WIDTH } from "@satd/model";
import { useGameStore } from "../../state/game.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { PREFAB_PICTURE_SIZE } from "../consts/prefab.const.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { createLayouter } from "../layout/layouter.helper.ts";
import { takeShot } from "../shot/shot.helper.ts";
import { createOutlinePainter } from "../stage/outline-painter.helper.ts";
import { readStageTheme } from "../stage/theme.helper.ts";
import { getJointBounds } from "../textdraw/joint.helper.ts";
import { createQueue } from "../utils/queue.ts";
import { getScreenRect } from "../view/units.helper.ts";



/**
 * @description
 * How far what a picture shows stays from its edges, in CSS pixels
 */
const MARGIN = 6;

/**
 * @description
 * Draw the picture of a prefab, or of something ready-made, in outline, the way the canvas shows it while nothing is known of the user's game: as large as fits, in the middle
 *
 * @param canvas - The canvas to draw on, which is given its size
 * @param document - What is in it
 * @param size - How large the picture is, in CSS pixels
 * @param ratio - How many pixels of the screen a CSS pixel takes
 * @param isScreen - Whether it is a picture of the whole screen and not of what is in it, which fills it then
 */
function paintOutline(canvas: HTMLCanvasElement, document: IDocument, size: ISize, ratio: number, isScreen: boolean = false): void {
  const context = canvas.getContext("2d");
  const { data } = useGameStore.getState();
  const { screen } = useViewStore.getState();
  const margin = isScreen ? 0 : MARGIN;
  const hidden = new Set<string>();
  const layout = createLayouter().layout(document.textdraws, hidden, data, screen);
  const bounds = isScreen ? getScreenRect(screen) : getJointBounds(document.textdraws, layout, document.groups);

  canvas.width = Math.round(size.width * ratio);
  canvas.height = Math.round(size.height * ratio);

  if (context === null || bounds === null) {
    return;
  }

  const zoom = Math.min((size.width - margin * 2) / Math.max(bounds.width, 1), (size.height - margin * 2) / Math.max(bounds.height, 1));
  const frame: IContentFrame = {
    document,
    hidden,
    layout,
    mode: EViewMode.OUTLINE,
    revision: 0,
    background: DEFAULT_BACKGROUND,
    picture: null,
    hud: [],
    camera: { x: bounds.x + bounds.width / 2 - size.width / 2 / zoom, y: bounds.y + bounds.height / 2 - size.height / 2 / zoom, zoom },
    screen,
    pixels: { width: canvas.width, height: canvas.height },
    ratio,
  };
  const theme = readStageTheme();

  // The names of what is in it would hide it at this size. Its lines are as light as its texts are, since what the picture lies on is far lighter than a screen.
  createOutlinePainter({ ...theme, name: "transparent", outline: theme.text, outerOutline: theme.text, outerText: theme.text }).paint(context, frame);
}

/**
 * @description
 * How many pictures are painted at a time. Each takes a thread of its own, and a page of projects asks for dozens at once.
 */
const MOST_AT_ONCE = 3;

/**
 * @description
 * Has the pictures wait for one another
 */
const inQueue = createQueue(MOST_AT_ONCE);

/**
 * @description
 * Draw what the game draws over an outline, where the user's game is known. The outline stays where it could not be painted.
 *
 * @param canvas - The canvas, which has its size
 * @param init - What the game is to draw
 * @param signal - Told when the picture is no longer wanted
 * @param toPlace - Tells where on the canvas the picture goes, in its pixels
 * @returns A promise that settles once it is drawn, or is no longer wanted
 */
async function paintShot(canvas: HTMLCanvasElement, init: Pick<IShotInit, "around" | "document" | "scale">, signal: AbortSignal, toPlace: (image: ISize) => IRect): Promise<void> {
  if (useGameStore.getState().game === null) {
    return;
  }

  const image = await inQueue(async () => {
    signal.throwIfAborted();

    const { file } = await takeShot({ ...init, background: false, hud: false }, signal);

    return createImageBitmap(file);
  }).catch(() => null);
  const context = canvas.getContext("2d");

  if (signal.aborted || image === null || context === null) {
    return;
  }

  const { height, width, x, y } = toPlace(image);

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = 1;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, x, y, width, height);
}

/**
 * @description
 * Draw a small picture of a prefab, or of something ready-made: as the game draws it where the user's game is known, and in outline otherwise, or where it could not be painted
 *
 * @param canvas - The canvas to draw on, which is given its size
 * @param document - What is in it
 * @param signal - Told when the picture is no longer wanted
 * @returns A promise that settles once the picture is drawn, or is no longer wanted
 */
export async function paintPicture(canvas: HTMLCanvasElement, document: IDocument, signal: AbortSignal): Promise<void> {
  const ratio = Math.max(1, devicePixelRatio);

  paintOutline(canvas, document, PREFAB_PICTURE_SIZE, ratio);

  await paintShot(canvas, { scale: null, around: document.textdraws.map(({ id }) => id), document }, signal, (image) => {
    // Nothing is shown larger than it is on the screen, where it would only be blurred.
    const scale = Math.min(ratio, (canvas.width - MARGIN * 2 * ratio) / image.width, (canvas.height - MARGIN * 2 * ratio) / image.height);
    const [width, height] = [image.width * scale, image.height * scale];

    return { x: (canvas.width - width) / 2, y: (canvas.height - height) / 2, width, height };
  });
}

/**
 * @description
 * Draw a small picture of a whole screen, which fills the canvas: as the game draws it where the user's game is known, and in outline otherwise, or where it could not be painted.
 * What lies behind the TextDraws is left to the page.
 *
 * @param canvas - The canvas to draw on, which is as large as the page shows it
 * @param document - What is on the screen
 * @param signal - Told when the picture is no longer wanted
 * @returns A promise that settles once the picture is drawn, or is no longer wanted
 */
export async function paintScreen(canvas: HTMLCanvasElement, document: IDocument, signal: AbortSignal): Promise<void> {
  const { clientHeight: height, clientWidth: width } = canvas;
  const ratio = Math.max(1, devicePixelRatio);

  paintOutline(canvas, document, { width, height }, ratio, true);

  // It is painted larger than it shows, up to that of a usual screen: what is round, and small letters, come out smooth then.
  const scale = Math.min(Math.max(Math.ceil(width * ratio * 2 / CANVAS_WIDTH), 2), 3);

  await paintShot(canvas, { scale, around: null, document }, signal, () => ({ x: 0, y: 0, width: canvas.width, height: canvas.height }));
}
