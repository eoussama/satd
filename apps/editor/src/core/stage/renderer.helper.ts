import type { TNullable } from "@eoussama/core";
import type { ISize } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { IRenderer } from "../types/renderer.type.ts";

import { invariant } from "@eoussama/core";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { findStale } from "./frame.helper.ts";
import { createOutlinePainter } from "./outline-painter.helper.ts";
import { paintOverlay } from "./overlay-painter.helper.ts";
import { readStageTheme } from "./theme.helper.ts";



/**
 * @description
 * What each canvas of the stage is styled with: laid over the whole stage, one on the other
 */
const CANVAS_CLASS = "absolute inset-0 block size-full";

/**
 * @description
 * Create one canvas of the stage and put it in the stage, over the ones already there
 *
 * @param container - The stage
 * @param layer - What the canvas is for, which it is found by
 * @returns The canvas
 */
function createCanvas(container: HTMLElement, layer: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");

  canvas.className = CANVAS_CLASS;
  canvas.dataset.layer = layer;
  container.append(canvas);

  return canvas;
}

/**
 * @description
 * Read how large the stage is in device pixels from what the browser measured of it.
 *
 * The size in CSS pixels, scaled by the pixel ratio and rounded, is right but for a pixel when the stage starts
 * between two device pixels. A browser that measures in device pixels says which it is, and is believed when it says
 * a size within a pixel of that one. It is not when it says anything else: a browser that stands in for another display,
 * as the device mode of the developer tools does, measures "device pixels" that are CSS pixels.
 *
 * @param entry - What the browser measured of the stage
 * @param ratio - How many device pixels a CSS pixel takes
 * @returns The size of the stage in device pixels
 */
function readPixels(entry: ResizeObserverEntry, ratio: number): ISize {
  const scaled = { width: Math.round(entry.contentRect.width * ratio), height: Math.round(entry.contentRect.height * ratio) };
  const [exact] = entry.devicePixelContentBoxSize ?? [];

  if (exact !== undefined && Math.abs(exact.inlineSize - scaled.width) <= 1 && Math.abs(exact.blockSize - scaled.height) <= 1) {
    return { width: exact.inlineSize, height: exact.blockSize };
  }

  return scaled;
}

/**
 * @description
 * Create the renderer of the stage. It puts two canvases in the stage, one over the other and each as large as the stage
 * in device pixels: one for the content, the game's screen and the document, and one for the overlay, the grid and the rulers.
 *
 * It listens to the stores by itself, with no component between them and the canvases. After a change it works out
 * which canvases no longer show what they should, and draws those on the next animation frame. A change neither canvas shows
 * asks for no frame, so nothing is drawn while the editor is idle. When the stage changes size the canvases are drawn
 * at once, in the frame the browser lays them out in, so that resizing never shows an empty canvas.
 *
 * @param container - The stage: the element that holds the canvases and gives them their size
 * @returns The renderer, to dispose of when the stage goes away
 */
export function createRenderer(container: HTMLElement): IRenderer {
  const content = createCanvas(container, "content");
  const overlay = createCanvas(container, "overlay");
  const context = overlay.getContext("2d");

  invariant(context, "The browser gave the stage no 2D context to draw the overlay on");

  const theme = readStageTheme();
  let painter = createOutlinePainter(content, theme);

  let pixels: ISize = { width: 0, height: 0 };
  let ratio = 1;
  let drawn: TNullable<IFrame> = null;
  let request: TNullable<number> = null;
  let disposed = false;

  // The game's screen is the one thing of the stage to name: the overlay only helps the eye, and takes no pointer.
  content.setAttribute("role", "img");
  content.setAttribute("aria-label", "Game screen");
  overlay.setAttribute("aria-hidden", "true");
  overlay.classList.add("pointer-events-none");

  /**
   * @description
   * Take the picture of the stores a frame is drawn from
   *
   * @returns The frame the canvases should show now
   */
  const read = (): IFrame => {
    const { camera, screen, options } = useViewStore.getState();

    return {
      document: useDocumentStore.getState().history.present.state,
      camera,
      screen,
      options,
      cursor: useCursorStore.getState().position,
      pixels,
      ratio,
    };
  };

  /**
   * @description
   * Draw the canvases that no longer show what they should, and remember what they show now
   */
  const draw = (): void => {
    const next = read();
    const stale = findStale(drawn, next);

    request = null;

    if (stale.content) {
      painter.paint(next);
    }

    if (stale.overlay) {
      paintOverlay(context, next, theme);
    }

    drawn = next;
  };

  /**
   * @description
   * Ask for a frame to draw in, if a canvas no longer shows what it should and none is asked for yet
   */
  const schedule = (): void => {
    const stale = findStale(drawn, read());

    if (request === null && (stale.content || stale.overlay)) {
      request = requestAnimationFrame(draw);
    }
  };

  /**
   * @description
   * Draw everything again on the next frame, whatever the canvases show, once the interface font has arrived:
   * words drawn before it were drawn in another font. The painter had measured that other font too,
   * so it gives way to one that has measured nothing.
   */
  const redraw = (): void => {
    if (!disposed) {
      painter = createOutlinePainter(content, theme);
      drawn = null;
      schedule();
    }
  };

  const observer = new ResizeObserver((entries) => {
    const entry = entries.at(-1);

    if (entry === undefined) {
      return;
    }

    const bounds = container.getBoundingClientRect();

    ratio = window.devicePixelRatio;
    pixels = readPixels(entry, ratio);

    // Giving a canvas a size clears it, so both are drawn again, and now: the browser paints right after this.
    for (const canvas of [content, overlay]) {
      canvas.width = pixels.width;
      canvas.height = pixels.height;
    }

    drawn = null;
    useViewStore.getState().resizeStage({ x: bounds.x, y: bounds.y, width: entry.contentRect.width, height: entry.contentRect.height });

    if (request !== null) {
      cancelAnimationFrame(request);
    }

    draw();
  });

  // Not every browser measures in device pixels, and one that does not refuses to be asked.
  try {
    observer.observe(container, { box: "device-pixel-content-box" });
  }
  catch {
    observer.observe(container);
  }

  const unsubscribes = [
    useDocumentStore.subscribe(schedule),
    useViewStore.subscribe(schedule),
    useCursorStore.subscribe(schedule),
  ];

  void document.fonts?.ready.then(redraw);

  return {
    dispose(): void {
      disposed = true;
      observer.disconnect();
      unsubscribes.forEach(unsubscribe => unsubscribe());

      if (request !== null) {
        cancelAnimationFrame(request);
      }

      content.remove();
      overlay.remove();
    },
  };
}
