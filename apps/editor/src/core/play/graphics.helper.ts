import type { TNullable } from "@eoussama/core";

import type { createGamePainter } from "../stage/game-painter.helper.ts";
import type { IGamePainter } from "../types/painter.type.ts";



/**
 * @description
 * The canvas the preview has the graphics card paint on. It is the same one each time the preview opens: a browser gives a page a few contexts
 * of the graphics card at most, and takes the oldest away for one too many, which would be that of the canvas of the editor.
 * It holds nothing while the preview is closed.
 */
let canvas: TNullable<HTMLCanvasElement> = null;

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
  readonly painter: IGamePainter;
}

/**
 * @description
 * Have the graphics card paint for the preview, with what paints the game view of the editor
 *
 * @param create - Makes what paints the game view
 * @param onChange - Called when what the canvas shows is lost, or can be painted again
 * @returns The canvas and what paints on it, or null when the browser gives nothing to paint with
 */
export function openGraphics(create: typeof createGamePainter, onChange: () => void): TNullable<IPlayGraphics> {
  canvas ??= document.createElement("canvas");

  const painter = create(canvas, onChange);

  if (painter === null) {
    // One that is lost or never was is not asked again.
    canvas = null;

    return null;
  }

  return { canvas, painter };
}
