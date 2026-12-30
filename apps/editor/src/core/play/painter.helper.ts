import type { TNullable } from "@eoussama/core";
import type { IRect } from "@satd/viewport";

import type { IPlayFrame, IPlayPainter } from "../types/play.type.ts";
import type { IPlayGraphics } from "./graphics.helper.ts";

import { invariant } from "@eoussama/core";
import { toCssColor } from "../color/color.helper.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { paintBackdrop } from "../stage/backdrop.helper.ts";
import { paintClientLayer, paintHudImages } from "../stage/hud-painter.helper.ts";
import { createOutlinePainter } from "../stage/outline-painter.helper.ts";
import { readStageTheme } from "../stage/theme.helper.ts";
import { getLayoutBounds } from "../textdraw/bounds.helper.ts";
import { isSameBackground } from "../view/background.helper.ts";
import { isSameSize } from "../view/screen.helper.ts";



/**
 * @description
 * What a canvas of the preview is styled with: laid over all of the game's screen, and out of the way of the pointer
 */
const CANVAS_CLASS = "pointer-events-none absolute inset-0 block size-full";

/**
 * @description
 * How far what is drawn in outline reaches beyond the rectangle of its TextDraw, in CSS pixels: the shade under its lines and around its letters
 */
const REACH = 4;

/**
 * @description
 * Check if two sets hold the same ids
 *
 * @param first - A set, or null for none
 * @param second - Another
 * @returns True if they do, false otherwise
 */
function isSameSet(first: TNullable<ReadonlySet<string>>, second: TNullable<ReadonlySet<string>>): boolean {
  return first === second || (first !== null && second !== null && first.size === second.size && [...first].every(id => second.has(id)));
}

/**
 * @description
 * Check if two rectangles touch
 *
 * @param first - A rectangle
 * @param second - Another
 * @returns True if some of each is in the other, false otherwise
 */
function isTouching(first: IRect, second: IRect): boolean {
  return first.x < second.x + second.width && second.x < first.x + first.width && first.y < second.y + second.height && second.y < first.y + first.height;
}

/**
 * @description
 * Tell where the outline of each TextDraw of a frame can be, with all it reaches
 *
 * @param frame - The frame
 * @returns The rectangles, in whole device pixels, by the id of the TextDraw
 */
function toPlaces(frame: IPlayFrame): ReadonlyMap<string, IRect> {
  const { camera, document, layout, ratio } = frame;
  const scale = camera.zoom * ratio;
  const reach = Math.ceil(REACH * ratio);

  return new Map(document.textdraws.map((textdraw) => {
    const bounds = getLayoutBounds(textdraw, layout.layouts.get(textdraw.id) ?? null, layout.screen);
    const [x, y] = [Math.floor(bounds.x * scale) - reach, Math.floor(bounds.y * scale) - reach];

    return [textdraw.id, { x, y, width: Math.ceil((bounds.x + bounds.width) * scale) + reach - x, height: Math.ceil((bounds.y + bounds.height) * scale) + reach - y }];
  }));
}

/**
 * @description
 * Create the painter of the preview. It paints with what the canvas of the editor is painted with, on canvases that are each as large
 * as the game's screen shows, one over the other:
 *
 * - The ground: what the project has behind its TextDraws, with what shows of the HUD of the game over it.
 *   It is painted again only when that is something else, or the size is.
 * - The game: the TextDraws as the game draws them, on the graphics card.
 * - The lines: the TextDraws in outline, all of them without the game's files, and otherwise those the game view has no pixels for.
 *   When something else is pointed at, only what lies around it is drawn again, so that a screen full of TextDraws follows the pointer.
 * - The client: what shows of SA-MP over every TextDraw, such as the chat. It has no pixels while nothing of that does.
 *
 * What is pointed at has the hover color: the way the game does it where the game view paints it, and in outline in its letters or its picture.
 * Nothing of the editor is on it, and nothing beyond the edge of the screen shows.
 *
 * @param host - The element to put the canvases in, which is as large as the game's screen shows
 * @param getGraphics - Gives what paints on the graphics card, or null while there is none
 * @returns The painter
 */
export function createPlayPainter(host: HTMLElement, getGraphics: () => TNullable<IPlayGraphics>): IPlayPainter {
  const [ground, lines, client] = ["ground", "lines", "client"].map((layer) => {
    const canvas = document.createElement("canvas");

    canvas.dataset.layer = layer;

    return canvas;
  });

  invariant(ground !== undefined && lines !== undefined && client !== undefined, "The preview has three canvases of its own");

  const [groundContext, linesContext] = [ground.getContext("2d", { alpha: false }), lines.getContext("2d")];

  invariant(groundContext !== null && linesContext !== null, "The browser gave the preview no 2D context to paint on");

  // The colors over the game's screen are the same in both looks of the editor, so they are read once. Nothing lies beyond its edge here.
  const theme = readStageTheme();
  const outlines = createOutlinePainter({ ...theme, outerOutline: theme.outline, outerText: theme.text });

  // What the canvases show, and what of it is in outline: nothing, all of it for null, or some.
  let painted: TNullable<IPlayFrame> = null;
  let outlined: TNullable<ReadonlySet<string>> = null;
  let places: TNullable<ReadonlyMap<string, IRect>> = null;

  for (const canvas of [ground, lines, client]) {
    canvas.className = CANVAS_CLASS;
    canvas.setAttribute("aria-hidden", "true");
    host.append(canvas);
  }

  /**
   * @description
   * Paint the screen on the graphics card, on its canvas over the ground
   *
   * @param frame - The frame
   * @returns The ids of the TextDraws it has no pixels for, or null when it painted nothing
   */
  const paintGame = (frame: IPlayFrame): TNullable<ReadonlySet<string>> => {
    const graphics = getGraphics();

    if (graphics === null) {
      return null;
    }

    const { canvas, painter } = graphics;

    if (canvas.parentElement !== host) {
      canvas.className = CANVAS_CLASS;
      canvas.dataset.layer = "game";
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.imageRendering = "pixelated";
      ground.after(canvas);
    }

    // Giving a canvas a size clears it, also when it is the one it has.
    if (!isSameSize(canvas, frame.pixels)) {
      Object.assign(canvas, frame.pixels);
    }

    const unpainted = frame.mode === EViewMode.GAME ? painter.paint({ ...frame, layout: frame.tint() }) : null;

    canvas.style.visibility = unpainted === null ? "hidden" : "visible";

    return unpainted;
  };

  /**
   * @description
   * Draw what is in outline, where it is no longer what it was
   *
   * @param frame - The frame, in the view it shows in
   * @param unpainted - The ids of the ones that are in outline, or null when all of them are
   * @param isAnew - Whether nothing of what is drawn can stay
   */
  const paintLines = (frame: IPlayFrame, unpainted: TNullable<ReadonlySet<string>>, isAnew: boolean): void => {
    const { hoverColor, layout, pixels, pointed } = frame;
    const isOutlined = (id: string): boolean => unpainted === null || unpainted.has(id);
    const isPointedAlone = !isAnew && painted?.layout === layout && painted.hoverColor === hoverColor && isSameSet(outlined, unpainted);

    /**
     * @description
     * Draw some of what is in outline, what is pointed at in the hover color
     *
     * @param isDrawn - Tells whether a TextDraw is drawn, by its id
     */
    const draw = (isDrawn: (id: string) => boolean): void => {
      outlines.paint(linesContext, frame, id => isDrawn(id) && !pointed.has(id));

      if (pointed.size > 0) {
        outlines.paint(linesContext, frame, id => isDrawn(id) && pointed.has(id), toCssColor(hoverColor));
      }
    };

    if (!isPointedAlone) {
      places = null;
      linesContext.clearRect(0, 0, pixels.width, pixels.height);

      if (unpainted === null || unpainted.size > 0) {
        draw(isOutlined);
      }

      return;
    }

    const before = painted?.pointed ?? pointed;
    const changed = [...before, ...pointed].filter(id => before.has(id) !== pointed.has(id) && isOutlined(id));

    if (changed.length === 0) {
      return;
    }

    const known = places ?? toPlaces(frame);
    const damaged = changed.flatMap(id => known.get(id) ?? []);

    places = known;
    linesContext.save();
    linesContext.beginPath();
    damaged.forEach(({ x, y, width, height }) => linesContext.rect(x, y, width, height));
    linesContext.clip();
    damaged.forEach(({ x, y, width, height }) => linesContext.clearRect(x, y, width, height));
    draw((id) => {
      const place = known.get(id);

      return isOutlined(id) && place !== undefined && damaged.some(other => isTouching(other, place));
    });
    linesContext.restore();
  };

  return {
    paint(frame: IPlayFrame): boolean {
      const { background, hud, picture, pixels, ratio, screen } = frame;
      const board = { x: 0, y: 0, ...pixels };
      const isResized = painted === null || !isSameSize(painted.pixels, pixels) || painted.ratio !== ratio;
      const isElsewhere = isResized || !isSameBackground(painted?.background ?? background, background) || painted?.picture !== picture || painted.hud !== hud;

      if (isResized) {
        Object.assign(ground, pixels);
        Object.assign(lines, pixels);
      }

      if (isElsewhere) {
        paintBackdrop(groundContext, board, pixels, ratio, background, picture, theme);
        paintHudImages(groundContext, board, screen, hud.filter(image => !image.isOver));
        paintClientLayer(client, board, frame);
      }

      const unpainted = paintGame(frame);

      // Where the graphics card paints nothing the screen is in outline, whatever was asked for. What lies behind says how its lines are drawn.
      paintLines(unpainted === null ? { ...frame, mode: EViewMode.OUTLINE } : frame, unpainted, isElsewhere);
      painted = frame;
      outlined = unpainted;

      return frame.mode === EViewMode.OUTLINE || unpainted !== null;
    },

    dispose(): void {
      getGraphics()?.canvas.remove();
      [ground, lines, client].forEach(canvas => canvas.remove());
    },
  };
}
