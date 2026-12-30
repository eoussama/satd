import type { TNullable } from "@eoussama/core";
import type { IHudPicture } from "@satd/hud";
import type { ISurface, ITextures } from "@satd/raster";
import type { IRect, ISize } from "@satd/viewport";

import type { IPaintedShot, IShotBackdrop, IShotRequest } from "../types/shot.type.ts";

import { invariant } from "@eoussama/core";
import { toChannels } from "@satd/model";
import { compositeSurface, createSurface, paintDisplayList, toPlainPixels } from "@satd/raster";
import { getCover } from "../background/scene.helper.ts";
import { CHECKER_SIZE } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { encodePng } from "./png.helper.ts";



/**
 * @description
 * How many bytes a pixel takes: red, green, blue and alpha
 */
const CHANNELS = 4;

/**
 * @description
 * How many pixels are read back to see whether the browser gives what was drawn
 */
const PROBE = 8;

/**
 * @description
 * How far a channel can be from what was drawn. A browser may change a few of them by one, which nobody sees.
 */
const NOISE = 1;

/**
 * @description
 * Fill a screen with squares of two shades, counted from its top left corner
 *
 * @param screen - How large the screen is, in pixels
 * @param squares - The two shades
 * @returns The pixels of the screen
 */
function drawCheckerboard(screen: ISize, squares: IShotBackdrop["squares"]): Uint8Array<ArrayBuffer> {
  const pixels = new Uint32Array(screen.width * screen.height);
  // Each shade as the number its four bytes are, in the order this computer keeps them, so that a run of pixels is filled at once.
  const shades = squares.map(toChannels).map(({ red, green, blue }) => new Uint32Array(Uint8Array.of(red, green, blue, 0xFF).buffer)[0] ?? 0);

  for (let y = 0; y < screen.height; y++) {
    for (let x = 0; x < screen.width; x += CHECKER_SIZE) {
      const start = y * screen.width + x;

      pixels.fill(shades[(x / CHECKER_SIZE + Math.floor(y / CHECKER_SIZE)) % 2] ?? 0, start, start + Math.min(CHECKER_SIZE, screen.width - x));
    }
  }

  return new Uint8Array(pixels.buffer);
}

/**
 * @description
 * Check if the browser gives back the black that was drawn on a canvas. One that is set to keep sites from knowing it by its graphics,
 * as Firefox can be, gives stripes in the place of what was drawn, and says nothing of it.
 *
 * @param context - The canvas, black in its top left corner
 * @returns True if it does, false otherwise
 */
function givesBack(context: OffscreenCanvasRenderingContext2D): boolean {
  return context.getImageData(0, 0, PROBE, 1).data.every((value, index) => Math.abs(value - (index % CHANNELS === CHANNELS - 1 ? 0xFF : 0)) <= NOISE);
}

/**
 * @description
 * Lay a picture over a screen the way the stage lays one behind the TextDraws: stretched over it, or covering it. Black lies behind what of it is see-through.
 * A browser that does not give back what is drawn is told of, since the picture would have something else behind the TextDraws.
 *
 * @param screen - How large the screen is, in pixels
 * @param image - The picture
 * @param isCover - Whether it covers the screen with its middle
 * @returns The pixels of the screen
 */
function drawImage(screen: ISize, image: ImageBitmap, isCover: boolean): Uint8Array<ArrayBuffer> {
  const context = new OffscreenCanvas(screen.width, screen.height).getContext("2d", { willReadFrequently: true });

  invariant(context, "The browser gives no canvas to draw the picture behind the TextDraws on");

  context.fillStyle = "#000000";
  context.fillRect(0, 0, screen.width, screen.height);
  invariant(givesBack(context), "This browser is set to keep sites from reading pictures, so the one behind the TextDraws cannot be in the export. Turn the background off, or allow it for this site.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  if (isCover) {
    const part = getCover(image, screen);

    context.drawImage(image, part.x, part.y, part.width, part.height, 0, 0, screen.width, screen.height);
  }
  else {
    context.drawImage(image, 0, 0, screen.width, screen.height);
  }

  return new Uint8Array(context.getImageData(0, 0, screen.width, screen.height).data.buffer);
}

/**
 * @description
 * Make the surface the TextDraws are painted on: the frame that lies behind them, or nothing at all.
 * The game blends its TextDraws over the frame it has drawn, and rounds each pixel as it does. So they are painted on the frame itself,
 * and not on nothing to be laid over it afterward, which would round twice.
 *
 * @param screen - How large the screen is, in pixels
 * @param backdrop - What lies behind the TextDraws, or null for nothing
 * @returns The surface
 */
function createFrame(screen: ISize, backdrop: TNullable<IShotBackdrop>): ISurface {
  const { width, height } = screen;

  if (backdrop?.kind === EBackground.CHECKERBOARD) {
    return { width, height, pixels: drawCheckerboard(screen, backdrop.squares) };
  }

  if (backdrop?.kind === EBackground.PICTURE && backdrop.image !== null) {
    return { width, height, pixels: drawImage(screen, backdrop.image, backdrop.isCover) };
  }

  const [error, surface] = createSurface(width, height, backdrop?.color ?? 0);

  if (error !== null) {
    throw error;
  }

  return surface;
}

/**
 * @description
 * Lay pictures of parts of the HUD over a screen, each where it is on it
 *
 * @param frame - The screen as it is painted so far
 * @param pictures - The pictures, the first under the others
 * @returns The screen with the pictures over it
 */
function layPictures(frame: ISurface, pictures: ReadonlyArray<IHudPicture>): ISurface {
  return pictures.reduce((under, { surface, left, top }) => {
    const [error, laid] = compositeSurface(under, surface, 1, left, top);

    if (error !== null) {
      throw error;
    }

    return laid;
  }, frame);
}

/**
 * @description
 * Cut a rectangle out of the pixels of a screen
 *
 * @param pixels - The pixels of the screen, row by row
 * @param screen - How large the screen is, in pixels
 * @param crop - The rectangle, in whole pixels, all of it on the screen
 * @returns The pixels of the rectangle, or the same ones when it is the whole screen
 */
export function cropPixels(pixels: Uint8Array<ArrayBuffer>, screen: ISize, crop: IRect): Uint8Array<ArrayBuffer> {
  if (crop.width === screen.width && crop.height === screen.height) {
    return pixels;
  }

  const cut = new Uint8Array(crop.width * crop.height * CHANNELS);

  for (let row = 0; row < crop.height; row++) {
    const from = ((crop.y + row) * screen.width + crop.x) * CHANNELS;

    cut.set(pixels.subarray(from, from + crop.width * CHANNELS), row * crop.width * CHANNELS);
  }

  return cut;
}

/**
 * @description
 * Paint a picture of the game's screen and write it as a PNG file. It is painted by @satd/raster, the reference for the game's pixels:
 * it works each pixel out in whole numbers as the game's graphics card does, and gives the same picture on every computer,
 * where the renderer of the stage leaves the last step of a pixel to the graphics card it runs on.
 * It takes its time, which is why it runs in a worker.
 *
 * @param request - What the picture is painted from
 * @returns A promise that settles with the picture, or rejects with why it could not be painted
 */
export async function paintShot(request: IShotRequest): Promise<IPaintedShot> {
  const { list, screen, crop, backdrop, over, under } = request;
  const textures: ITextures = {
    sheets: new Map(request.textures.sheets),
    sprites: new Map(request.textures.sprites),
    previews: new Map(request.previews),
    buttons: new Map(request.textures.buttons),
  };
  const [unpainted, painting] = paintDisplayList(layPictures(createFrame(screen, backdrop), under), list, textures);

  if (unpainted !== null) {
    throw unpainted;
  }

  const [unread, pixels] = toPlainPixels(layPictures(painting.surface, over));

  if (unread !== null) {
    throw unread;
  }

  return { png: await encodePng(crop.width, crop.height, cropPixels(pixels, screen, crop)), skipped: painting.skipped };
}
