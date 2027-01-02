import type { IScreenLayout } from "@satd/layout";
import type { IDocument } from "@satd/model";
import type { IReadPicture } from "@satd/picture";

import type { IGameSource, IPaintedScreen, IPaintInit } from "../types/index.ts";

import { layoutScreenFrom } from "@satd/layout";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";
import { paintDisplayList, toPlainPixels } from "@satd/raster";



/**
 * @description
 * The colors that stand in for a world behind the TextDraws: a sky over the ground, neither dark nor light, so that a see-through panel shows as one
 * and white and black letters are both seen
 */
const SKY: readonly [number, number, number] = [120, 148, 172];
const GROUND: readonly [number, number, number] = [104, 102, 84];

/**
 * @description
 * Make what lies behind the TextDraws
 *
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels high it is
 * @param behind - The picture that does, or nothing for the stand-in
 * @returns Its pixels, all of them solid
 */
function layBehind(width: number, height: number, behind: IReadPicture | undefined): Uint8Array<ArrayBuffer> {
  const pixels = new Uint8Array(width * height * 4);
  const all = new Uint32Array(pixels.buffer);

  if (behind === undefined) {
    for (let y = 0; y < height; y++) {
      const share = y / height;
      const shade = share < 0.55 ? SKY.map(channel => channel + 40 * share) : GROUND.map(channel => channel - 50 * (share - 0.55));

      all.fill(new Uint32Array(Uint8Array.of(...shade, 255).buffer)[0] ?? 0, y * width, (y + 1) * width);
    }

    return pixels;
  }

  // Each pixel is the one of the picture that lies there: whoever compares wants the colors there are, and none that come of two of them.
  const from = Uint32Array.from({ length: width }, (_, x) => Math.min(behind.width - 1, Math.floor((x + 0.5) * behind.width / width)));
  const own = new Uint32Array(behind.pixels.slice().buffer);

  for (let y = 0; y < height; y++) {
    const row = Math.min(behind.height - 1, Math.floor((y + 0.5) * behind.height / height)) * behind.width;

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
 * Cut a part out of a picture
 *
 * @param picture - The picture
 * @param left - Where the part starts across, in pixels
 * @param top - Where it starts down
 * @param width - How wide it is
 * @param height - How high it is
 * @returns The part
 */
export function cutPicture(picture: IReadPicture, left: number, top: number, width: number, height: number): IReadPicture {
  const pixels = new Uint8Array(width * height * 4);

  for (let row = 0; row < height; row++) {
    const from = ((top + row) * picture.width + left) * 4;

    pixels.set(picture.pixels.subarray(from, from + width * 4), row * width * 4);
  }

  return { width, height, pixels };
}

/**
 * @description
 * Lay a screen out as the game does
 *
 * @param document - The screen
 * @param game - What the server draws with
 * @param width - How many pixels wide the screen of the player is
 * @param height - How many pixels high it is
 * @returns Where everything is, in pixels, and what the game paints
 */
export function layScreen(document: IDocument, game: IGameSource, width: number, height: number): IScreenLayout {
  return layoutScreenFrom(null, document.textdraws, game.data, { width, height });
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
  const { list } = layScreen(document, game, width, height);
  const { notes, textures } = await game.draw(list);
  const [unpainted, painting] = paintDisplayList({ width, height, pixels: layBehind(width, height, behind) }, list, textures);

  if (unpainted !== null) {
    throw unpainted;
  }

  const [unread, pixels] = toPlainPixels(painting.surface);

  if (unread !== null) {
    throw unread;
  }

  const picture = { width, height, pixels };

  if (area === undefined) {
    return { ...picture, notes };
  }

  const left = Math.max(0, Math.min(width - 1, Math.floor(area.x * width / CANVAS_WIDTH)));
  const top = Math.max(0, Math.min(height - 1, Math.floor(area.y * height / CANVAS_HEIGHT)));
  const right = Math.max(left + 1, Math.min(width, Math.ceil((area.x + area.width) * width / CANVAS_WIDTH)));
  const bottom = Math.max(top + 1, Math.min(height, Math.ceil((area.y + area.height) * height / CANVAS_HEIGHT)));

  return { ...cutPicture(picture, left, top, right - left, bottom - top), notes };
}
