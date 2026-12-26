import type { IContentFrame } from "../types/frame.type.ts";
import type { IContentPainter, IOutlinePainter } from "../types/painter.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { invariant } from "@eoussama/core";
import { snapCamera, worldToDevicePixelRect } from "@satd/viewport";
import { STAGE_LABEL_GAP, STAGE_LABEL_TEXT } from "../consts/stage.const.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { labelScreen } from "../view/screen.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";
import { paintBackdrop } from "./backdrop.helper.ts";
import { paintHudImages } from "./hud-painter.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



/**
 * @description
 * Create the painter of the content of the stage. It paints what surrounds the game's screen, the screen itself
 * with what the project shows behind its TextDraws and what shows of the HUD of the game over that, a thin frame and a label that says its resolution and its shape.
 * In the outline view it paints every TextDraw of the document over the screen, in outline.
 * In the game view it paints none: the TextDraws are painted the way the game does on a canvas of their own, over this one.
 * It is drawn with the camera moved by half a device pixel at most, so that the corner of the game's screen lands
 * on the corner of a pixel and its edges are sharp.
 *
 * @param canvas - The canvas to paint on, which no other painter draws on
 * @param theme - The theme of the stage
 * @param outlines - What draws the TextDraws in outline
 * @returns The painter
 */
export function createContentPainter(canvas: HTMLCanvasElement, theme: IStageTheme, outlines: IOutlinePainter): IContentPainter {
  // The content covers the whole canvas, so the canvas needs no transparency of its own.
  const context = canvas.getContext("2d", { alpha: false });

  invariant(context, "The browser gave the stage no 2D context to paint the content on");

  return {
    paint(frame: IContentFrame): void {
      const { pixels, ratio, screen } = frame;
      const board = worldToDevicePixelRect(snapCamera(frame.camera, ratio), ratio, getScreenRect(screen));
      const line = getLineWidth(ratio);

      context.globalAlpha = 1;
      context.fillStyle = theme.surround;
      context.fillRect(0, 0, pixels.width, pixels.height);

      // The frame lies around the screen and covers none of its pixels.
      context.fillStyle = theme.frame;
      context.fillRect(board.x - line, board.y - line, board.width + line * 2, board.height + line * 2);
      paintBackdrop(context, board, pixels, ratio, frame.background, frame.picture, theme);
      paintHudImages(context, board, screen, frame.hud.filter(image => !image.isOver));

      context.font = `500 ${STAGE_LABEL_TEXT * ratio}px ${theme.font}`;
      context.textAlign = "left";
      context.textBaseline = "alphabetic";
      context.fillStyle = theme.label;
      context.fillText(labelScreen(screen), board.x, board.y - toDevicePixels(STAGE_LABEL_GAP, ratio));

      if (frame.mode === EViewMode.OUTLINE) {
        outlines.paint(context, frame);
      }
    },
  };
}
