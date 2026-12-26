import type { TNullable } from "@eoussama/core";

import type { createGamePainter } from "../stage/game-painter.helper.ts";
import type { IGamePainter } from "../types/painter.type.ts";



/**
 * @description
 * What the preview has on the graphics card
 */
export interface IPlayGraphics {

  /**
   * @description
   * The canvas it is painted on, to put in the page
   */
  readonly canvas: HTMLCanvasElement;

  /**
   * @description
   * What paints it
   */
  readonly painter: Pick<IGamePainter, "paint">;
}

/**
 * @description
 * What the preview has on the graphics card, or null until it first opened with files of the game. It is kept while the preview is closed,
 * so that it opens at once the next time. And it is one for all times: a browser gives a page a few contexts of the graphics card at most,
 * and takes the oldest away for one too many, which would be that of the canvas of the editor.
 */
let kept: TNullable<IPlayGraphics> = null;

/**
 * @description
 * Tells whoever shows the canvas now that what it shows is lost, or can be painted again
 */
let tell: () => void = () => {};

/**
 * @description
 * Have the graphics card paint for the preview, with what paints the game view of the editor
 *
 * @param create - Makes what paints the game view, the first time
 * @param onChange - Called when what the canvas shows is lost, or can be painted again, until the graphics are opened anew
 * @returns The canvas and what paints on it, or null when the browser gives nothing to paint with
 */
export function openGraphics(create: typeof createGamePainter, onChange: () => void): TNullable<IPlayGraphics> {
  tell = onChange;

  if (kept === null) {
    const canvas = document.createElement("canvas");
    const painter = create(canvas, () => tell());

    kept = painter === null ? null : { canvas, painter };
  }

  return kept;
}
