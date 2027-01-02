import type { IScreenLayout } from "@satd/layout";
import type { IDocument } from "@satd/model";
import type { IPart, IReadPicture } from "@satd/picture";

import type { IArea, IGameSource, IPaintedScreen, IPaintInit, ISize } from "../types/index.ts";

import { toSentTextDraw } from "@satd/fonts";
import { layoutScreenFrom } from "@satd/layout";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";
import { paintDisplayList } from "@satd/raster";



/**
 * @description
 * The colors that stand in for a world behind the TextDraws: a sky over the ground, neither dark nor light, so that a see-through panel shows as one
 * and white and black letters are both seen
 */
const SKY: readonly [number, number, number] = [120, 148, 172];
const GROUND: readonly [number, number, number] = [104, 102, 84];

/**
 * @description
 * Tell which pixels of a screen a part of the canvas takes
 *
 * @param area - The part, in units of the canvas, or nothing for all of it
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels high it is
 * @returns Those pixels, one at least
 */
function toPart(area: IArea | undefined, width: number, height: number): IPart {
  if (area === undefined) {
    return { x: 0, y: 0, width, height };
  }

  const x = Math.max(0, Math.min(width - 1, Math.floor(area.x * width / CANVAS_WIDTH)));
  const y = Math.max(0, Math.min(height - 1, Math.floor(area.y * height / CANVAS_HEIGHT)));
  const right = Math.max(x + 1, Math.min(width, Math.ceil((area.x + area.width) * width / CANVAS_WIDTH)));
  const bottom = Math.max(y + 1, Math.min(height, Math.ceil((area.y + area.height) * height / CANVAS_HEIGHT)));

  return { x, y, width: right - x, height: bottom - y };
}

/**
 * @description
 * Make what lies behind the TextDraws in a part of the screen
 *
 * @param screen - How large the whole screen is, in pixels
 * @param part - The part of it that is painted
 * @param behind - The picture that lies behind all of it, or nothing for the stand-in
 * @returns The pixels of the part, all of them solid
 */
function layBehind(screen: ISize, part: IPart, behind: IReadPicture | undefined): Uint8Array<ArrayBuffer> {
  const { height, width, x: left, y: top } = part;
  const pixels = new Uint8Array(width * height * 4);
  const all = new Uint32Array(pixels.buffer);

  if (behind === undefined) {
    for (let y = 0; y < height; y++) {
      const share = (top + y) / screen.height;
      const shade = share < 0.55 ? SKY.map(channel => channel + 40 * share) : GROUND.map(channel => channel - 50 * (share - 0.55));

      all.fill(new Uint32Array(Uint8Array.of(...shade, 255).buffer)[0] ?? 0, y * width, (y + 1) * width);
    }

    return pixels;
  }

  // Each pixel is the one of the picture that lies there: whoever compares wants the colors there are, and none that come of two of them.
  const from = Uint32Array.from({ length: width }, (_, x) => Math.min(behind.width - 1, Math.floor((left + x + 0.5) * behind.width / screen.width)));
  const own = new Uint32Array(behind.pixels.slice().buffer);

  for (let y = 0; y < height; y++) {
    const row = Math.min(behind.height - 1, Math.floor((top + y + 0.5) * behind.height / screen.height)) * behind.width;

    for (let x = 0; x < width; x++) {
      all[y * width + x] = own[row + (from[x] ?? 0)] ?? 0;
    }
  }

  for (let at = 3; at < pixels.length; at += 4) {
    pixels[at] = 255;
  }

  return pixels;
}

/**
 * @description
 * Lay a screen out as the game does, with each text as the server is given it
 *
 * @param document - The screen
 * @param game - What the server draws with
 * @param screen - How large the screen of the player is, in pixels
 * @returns Where everything is, in pixels, and what the game paints
 */
export function layScreen(document: IDocument, game: IGameSource, screen: ISize): IScreenLayout {
  return layoutScreenFrom(null, document.textdraws.map(toSentTextDraw), game.data, screen);
}

/**
 * @description
 * Paint a screen as the game does, pixel for pixel
 *
 * @param document - The screen
 * @param game - What the server draws with
 * @param init - How large it is, what lies behind it, and which part of it is wanted
 * @returns A promise that settles with the picture
 */
export async function paintScreen(document: IDocument, game: IGameSource, init: IPaintInit): Promise<IPaintedScreen> {
  const { area, behind, height, width } = init;
  const part = init.part ?? toPart(area, width, height);
  const { list } = layScreen(document, game, { width, height });
  const { notes, textures } = await game.draw(list);
  // Of a part no more is painted than that, and its pixels are the very ones the whole screen has there.
  const [unpainted, painting] = paintDisplayList({ width: part.width, height: part.height, pixels: layBehind({ width, height }, part, behind) }, list, textures, undefined, { x: part.x, y: part.y });

  if (unpainted !== null) {
    throw unpainted;
  }

  // What lies behind is solid, so every pixel is, and each color is there as it is.
  return { width: part.width, height: part.height, pixels: painting.surface.pixels, notes };
}
