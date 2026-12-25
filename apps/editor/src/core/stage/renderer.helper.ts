import type { TNullable } from "@eoussama/core";
import type { ISize } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { IRenderer } from "../types/renderer.type.ts";

import { invariant } from "@eoussama/core";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { createContentPainter } from "./content-painter.helper.ts";
import { findStale } from "./frame.helper.ts";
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
 * @param size - The size of the stage, in CSS pixels
 * @param exact - The size of the stage in device pixels as the browser measured it, or null when it did not
 * @param ratio - How many device pixels a CSS pixel takes
 * @returns The size of the stage in device pixels
 */
function readPixels(size: ISize, exact: TNullable<ISize>, ratio: number): ISize {
  const scaled = { width: Math.round(size.width * ratio), height: Math.round(size.height * ratio) };

  if (exact !== null && Math.abs(exact.width - scaled.width) <= 1 && Math.abs(exact.height - scaled.height) <= 1) {
    return exact;
  }

  return scaled;
}

/**
 * @description
 * Create the renderer of the stage. It puts two canvases in the stage, one over the other and each as large as the stage
 * in device pixels: one for the content, the game's screen and the document, and one for the overlay, the grid, the rulers
 * and the frames of the TextDraws that are selected or pointed at.
 *
 * It listens to the stores by itself, with no component between them and the canvases. After a change it works out
 * which canvases no longer show what they should, and draws those on the next animation frame. A change neither canvas shows
 * asks for no frame, so nothing is drawn while the editor is idle. When the stage changes size the canvases are drawn
 * at once, in the frame the browser lays them out in, so that resizing never shows an empty canvas.
 * They are sized and drawn again as well when the display changes how many device pixels it gives a pixel,
 * so that what was sharp on one display is sharp on the next.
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
  let painter = createContentPainter(content, theme);

  let size: ISize = { width: 0, height: 0 };
  let pixels: ISize = { width: 0, height: 0 };
  let ratio = window.devicePixelRatio;
  let drawn: TNullable<IFrame> = null;
  let request: TNullable<number> = null;
  let unwatch: TNullable<() => void> = null;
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
    const { history, hidden, selection } = useDocumentStore.getState();

    return {
      document: history.present.state,
      hidden,
      layout: readScreenLayout(),
      selection,
      hovered: useHoverStore.getState().id,
      camera,
      screen,
      options,
      rulerUnit: useSettingsStore.getState().settings.canvas.rulerUnit,
      cursor: useCursorStore.getState().position,
      pixels,
      ratio,
    };
  };

  /**
   * @description
   * Draw the canvases that no longer show what they should, and remember what they show now
   */
  const paint = (): void => {
    const next = read();
    const stale = findStale(drawn, next);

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
   * Give both canvases as many pixels as the stage has device pixels, and draw them at once:
   * giving a canvas a size clears it, and the browser paints right after this
   *
   * @param exact - The size of the stage in device pixels as the browser measured it, or null when it did not
   */
  const resize = (exact: TNullable<ISize>): void => {
    ratio = window.devicePixelRatio;
    pixels = readPixels(size, exact, ratio);

    for (const canvas of [content, overlay]) {
      canvas.width = pixels.width;
      canvas.height = pixels.height;
    }

    if (request !== null) {
      cancelAnimationFrame(request);
      request = null;
    }

    drawn = null;
    paint();
  };

  /**
   * @description
   * Draw in the frame that was asked for. Canvases sized for a display that has since changed how many device pixels
   * it gives a pixel are sized for it as it is now first, which draws them whole.
   */
  const draw = (): void => {
    request = null;

    if (window.devicePixelRatio !== ratio) {
      resize(null);
    }
    else {
      paint();
    }
  };

  /**
   * @description
   * Ask for a frame to draw in, if a canvas no longer shows what it should and none is asked for yet.
   * Canvases sized for another display than the stage is on now never show what they should.
   */
  const schedule = (): void => {
    const stale = findStale(drawn, read());

    if (request === null && (stale.content || stale.overlay || window.devicePixelRatio !== ratio)) {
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
      painter = createContentPainter(content, theme);
      drawn = null;
      schedule();
    }
  };

  /**
   * @description
   * Listen for the display to change how many device pixels it gives a pixel, which no measure of the stage tells of
   * while the stage stays as large as it was: the window was moved to another display, or the developer tools
   * stand in for one. The canvases would go on holding the pixels of the display they were sized on, and show blurred.
   * A browser can only be asked about one ratio at a time, so each change is heard once, and the next is listened for anew.
   * Where a browser tells of no change, the canvases are sized again in the first frame that is drawn after it.
   */
  const watch = (): void => {
    const query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);

    /**
     * @description
     * Size the canvases for the display as it is now, and listen for its next change
     */
    const onChange = (): void => {
      watch();
      resize(null);
    };

    query.addEventListener("change", onChange, { once: true });
    unwatch = () => query.removeEventListener("change", onChange);
  };

  const observer = new ResizeObserver((entries) => {
    const entry = entries.at(-1);

    if (entry === undefined) {
      return;
    }

    const bounds = container.getBoundingClientRect();
    const [exact] = entry.devicePixelContentBoxSize ?? [];

    size = { width: entry.contentRect.width, height: entry.contentRect.height };
    useViewStore.getState().resizeStage({ x: bounds.x, y: bounds.y, ...size });
    resize(exact === undefined ? null : { width: exact.inlineSize, height: exact.blockSize });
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
    useSettingsStore.subscribe(schedule),
    useCursorStore.subscribe(schedule),
    useHoverStore.subscribe(schedule),
    useGameStore.subscribe(schedule),
  ];

  watch();
  void document.fonts?.ready.then(redraw);

  return {
    dispose(): void {
      disposed = true;
      observer.disconnect();
      unwatch?.();
      unsubscribes.forEach(unsubscribe => unsubscribe());

      if (request !== null) {
        cancelAnimationFrame(request);
      }

      content.remove();
      overlay.remove();
    },
  };
}
