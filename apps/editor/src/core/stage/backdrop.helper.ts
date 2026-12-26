import type { TNullable } from "@eoussama/core";
import type { IRect, ISize } from "@satd/viewport";

import type { IBackdropPicture, IBackground } from "../types/background.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { getCover } from "../background/scene.helper.ts";
import { toCssColor } from "../color/color.helper.ts";
import { CHECKER_SIZE } from "../consts/background.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { getScreenColor } from "../view/background.helper.ts";



/**
 * @description
 * Draw the squares of the checkerboard over the part of the game's screen the canvas shows.
 * The squares are counted from the corner of the screen, so that they follow it as it is panned, and are as large
 * at every zoom: a whole number of device pixels, and at least one.
 *
 * @param context - The context to draw on
 * @param board - Where the game's screen lies on the canvas, in device pixels
 * @param shown - The part of the screen the canvas shows, in device pixels
 * @param ratio - How many device pixels a CSS pixel takes
 * @param theme - The theme of the stage
 */
function paintCheckerboard(context: CanvasRenderingContext2D, board: IRect, shown: IRect, ratio: number, theme: IStageTheme): void {
  const size = Math.max(Math.round(CHECKER_SIZE * ratio), 1);
  const right = shown.x + shown.width;
  const bottom = shown.y + shown.height;

  context.fillStyle = theme.checkerDark;
  context.fillRect(shown.x, shown.y, shown.width, shown.height);

  // Every other square is lighter. They are one path, filled at once.
  context.fillStyle = theme.checkerLight;
  context.beginPath();

  for (let row = Math.floor((shown.y - board.y) / size); board.y + row * size < bottom; row += 1) {
    const top = Math.max(board.y + row * size, shown.y);
    const height = Math.min(board.y + (row + 1) * size, bottom) - top;

    for (let column = Math.floor((shown.x - board.x) / size); board.x + column * size < right; column += 1) {
      if ((row + column) % 2 === 0) {
        const left = Math.max(board.x + column * size, shown.x);

        context.rect(left, top, Math.min(board.x + (column + 1) * size, right) - left, height);
      }
    }
  }

  context.fill();
}

/**
 * @description
 * Paint what the game's screen shows behind the TextDraws: black, one color, a checkerboard, or a picture.
 * The picture is stretched over the whole screen whatever its shape, which is how the game shows its frame on a window
 * of another shape. One of San Andreas covers it instead, cut where the screen has another shape. A project that says a picture and has none in this browser is shown over black.
 * Only the part of the screen the canvas shows is painted.
 *
 * @param context - The context to draw on
 * @param board - Where the game's screen lies on the canvas, in device pixels
 * @param pixels - How large the canvas is, in device pixels
 * @param ratio - How many device pixels a CSS pixel takes
 * @param background - What the screen shows
 * @param picture - The picture the project is laid over, or null when it has none
 * @param theme - The theme of the stage
 */
export function paintBackdrop(context: CanvasRenderingContext2D, board: IRect, pixels: ISize, ratio: number, background: IBackground, picture: TNullable<IBackdropPicture>, theme: IStageTheme): void {
  const left = Math.max(board.x, 0);
  const top = Math.max(board.y, 0);
  const shown = { x: left, y: top, width: Math.min(board.x + board.width, pixels.width) - left, height: Math.min(board.y + board.height, pixels.height) - top };

  if (shown.width <= 0 || shown.height <= 0) {
    return;
  }

  if (background.kind === EBackground.CHECKERBOARD) {
    paintCheckerboard(context, board, shown, ratio, theme);

    return;
  }

  const isColored = background.kind === EBackground.COLOR || background.kind === EBackground.WHITE;

  context.fillStyle = isColored ? toCssColor(getScreenColor(background)) : theme.screen;
  context.fillRect(shown.x, shown.y, shown.width, shown.height);

  if (background.kind === EBackground.PICTURE && picture !== null) {
    context.save();
    context.beginPath();
    context.rect(shown.x, shown.y, shown.width, shown.height);
    context.clip();
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    if (picture.isCover === true) {
      const part = getCover(picture, board);

      context.drawImage(picture.image, part.x, part.y, part.width, part.height, board.x, board.y, board.width, board.height);
    }
    else {
      context.drawImage(picture.image, board.x, board.y, board.width, board.height);
    }

    context.restore();
  }
}
