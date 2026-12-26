import type { TNullable } from "@eoussama/core";
import type { ISize } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { IGamePainter } from "../types/painter.type.ts";
import type { IRenderer } from "../types/renderer.type.ts";

import { invariant } from "@eoussama/core";
import { snapCamera, worldToDevicePixelRect } from "@satd/viewport";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useHudStore } from "../../state/hud.state.ts";
import { useLookStore } from "../../state/look.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { GAME_VIEW_PART } from "../consts/part.const.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { getGuides } from "../guide/keep.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { getViewMode } from "../view/mode.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";
import { createContentPainter } from "./content-painter.helper.ts";
import { findStale } from "./frame.helper.ts";
import { paintHudImages } from "./hud-painter.helper.ts";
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
 * The guides that show while they are hidden
 */
const NO_GUIDES: IFrame["guides"] = [];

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
 * Create the renderer of the stage. It puts four canvases in the stage, one over the other and each as large as the stage
 * in device pixels:
 *
 * - The content: what surrounds the game's screen and the screen itself, and in the outline view the TextDraws in outline.
 * - The game: the TextDraws as the game draws them, painted on the graphics card. It shows in the game view alone,
 *   and is see-through around the game's screen. What paints it is made once files of the game are known, and loaded then
 *   unless it is there: without them there is nothing to paint it with. A browser without WebGL2 has no use for it, and the view store is told so.
 * - The client: what SA-MP shows over every TextDraw, such as the chat. It has no pixels while nothing of that shows.
 * - The overlay: the grid, the guides, the rulers, the frames of the TextDraws that are selected or pointed at with the handles of the one
 *   that can be resized, what a drag shows, and in the game view the outlines of the TextDraws the game view has no pixels for.
 *
 * While the game view cannot paint, because the browser took its context away or the screen is larger than the graphics
 * card holds, the document shows in outline, and is painted the way the game does again as soon as that can be.
 * The view store is told of that too, so that the editor does not say the game view shows.
 *
 * It listens to the stores by itself, with no component between them and the canvases. After a change it works out
 * which canvases no longer show what they should, and draws those on the next animation frame. A change no canvas shows
 * asks for no frame, so nothing is drawn while the editor is idle. When the stage changes size the canvases are drawn
 * at once, in the frame the browser lays them out in, so that resizing never shows an empty canvas.
 * When the look of the editor changes they are drawn again with the colors of the new one, in the frame the rest of the page changes in.
 * They are sized and drawn again as well when the display changes how many device pixels it gives a pixel,
 * so that what was sharp on one display is sharp on the next.
 *
 * @param container - The stage: the element that holds the canvases and gives them their size
 * @returns The renderer, to dispose of when the stage goes away
 */
export function createRenderer(container: HTMLElement): IRenderer {
  const content = createCanvas(container, "content");
  const game = createCanvas(container, "game");
  const client = createCanvas(container, "client");
  const overlay = createCanvas(container, "overlay");
  const context = overlay.getContext("2d");
  const clientContext = client.getContext("2d");

  invariant(context, "The browser gave the stage no 2D context to draw the overlay on");
  invariant(clientContext, "The browser gave the stage no 2D context to draw what SA-MP shows on");

  // What draws holds on to the theme, whose colors are read again when the look of the editor changes: what it measured stays as it is.
  const theme = readStageTheme();
  let outlines = createOutlinePainter(theme);
  let painter = createContentPainter(content, theme, outlines);

  let size: ISize = { width: 0, height: 0 };
  let pixels: ISize = { width: 0, height: 0 };
  let ratio = window.devicePixelRatio;
  let drawn: TNullable<IFrame> = null;
  let unpainted: TNullable<ReadonlySet<string>> = null;
  let request: TNullable<number> = null;
  let unwatch: TNullable<() => void> = null;
  let disposed = false;

  // The game's screen is the one thing of the stage to name: what lies over it only helps the eye, and takes no pointer.
  content.setAttribute("role", "img");
  content.setAttribute("aria-label", "Game screen");

  for (const canvas of [game, client, overlay]) {
    canvas.setAttribute("aria-hidden", "true");
    canvas.classList.add("pointer-events-none");
  }

  // The game view shows only while it is the view and has painted.
  let graphics: TNullable<IGamePainter> = null;
  let isPrepared = false;

  game.style.visibility = "hidden";

  // A pixel of the canvas is a pixel of the display, but for what a browser rounds. It takes the nearest one then,
  // and never blends two of the game's into one that the game does not show.
  game.style.imageRendering = "pixelated";

  /**
   * @description
   * Take the picture of the stores a frame is drawn from
   *
   * @returns The frame the canvases should show now
   */
  const read = (): IFrame => {
    const { camera, screen, options, webgl, background } = useViewStore.getState();
    const { history, hidden, locked, selection } = useDocumentStore.getState();
    const { game: known, revision } = useGameStore.getState();

    return {
      document: history.present.state,
      hidden,
      layout: readScreenLayout(),
      mode: getViewMode(options, known !== null, webgl),
      revision,
      background,
      picture: usePictureStore.getState().picture,
      hud: useHudStore.getState().images,
      selection,
      hovered: useHoverStore.getState().id,
      locked,
      drag: useToolStore.getState().drag,
      camera,
      screen,
      options,
      guides: options.guides ? getGuides(history.present.state) : NO_GUIDES,
      guiding: useGuideStore.getState(),
      rulerUnit: useSettingsStore.getState().settings.canvas.rulerUnit,
      cursor: useCursorStore.getState().position,
      pixels,
      ratio,
    };
  };

  /**
   * @description
   * Draw what SA-MP shows over the TextDraws, on a canvas that has pixels for as long as anything of it shows
   *
   * @param frame - The frame being drawn
   */
  const paintClient = (frame: IFrame): void => {
    const images = frame.hud.filter(image => image.isOver);
    const { width, height } = images.length === 0 ? { width: 0, height: 0 } : frame.pixels;

    // Giving a canvas a size clears it, so one that has its size is cleared by hand.
    if (client.width !== width || client.height !== height) {
      client.width = width;
      client.height = height;
    }
    else {
      clientContext.clearRect(0, 0, width, height);
    }

    paintHudImages(clientContext, worldToDevicePixelRect(snapCamera(frame.camera, frame.ratio), frame.ratio, getScreenRect(frame.screen)), frame.screen, images);
  };

  /**
   * @description
   * Draw the canvases that no longer show what they should, and remember what they show now.
   * In the game view the TextDraws are painted the way the game does first. When that cannot be,
   * the frame is drawn in outline in its place.
   */
  const paint = (): void => {
    const next = read();
    const stale = findStale(drawn, next);

    if (stale.content) {
      unpainted = next.mode === EViewMode.GAME ? graphics?.paint(next) ?? null : null;
      game.style.visibility = unpainted === null ? "hidden" : "visible";
    }

    const shown = unpainted === null ? { ...next, mode: EViewMode.OUTLINE } : next;

    if (stale.content) {
      painter.paint(shown);
    }

    if (stale.client) {
      paintClient(shown);
    }

    if (stale.overlay) {
      paintOverlay(context, shown, theme, outlines, unpainted);
    }

    drawn = next;

    // The view store is told last: what it is told has it say that something changed, which the canvases show already.
    if (stale.content) {
      useViewStore.getState().setPainting(next.mode === EViewMode.OUTLINE || unpainted !== null);
    }
  };

  /**
   * @description
   * Give the canvases as many pixels as the stage has device pixels, and draw them at once:
   * giving a canvas a size clears it, and the browser paints right after this
   *
   * @param exact - The size of the stage in device pixels as the browser measured it, or null when it did not
   */
  const resize = (exact: TNullable<ISize>): void => {
    ratio = window.devicePixelRatio;
    pixels = readPixels(size, exact, ratio);

    for (const canvas of [content, game, overlay]) {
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
   * While another project is put in the stores it is asked for once, when all of that is there: the document of the one
   * on the screen of the other would be laid out for nothing.
   */
  const schedule = onceChanged((): void => {
    const stale = findStale(drawn, read());

    if (request === null && (stale.content || stale.client || stale.overlay || window.devicePixelRatio !== ratio)) {
      request = requestAnimationFrame(draw);
    }
  });

  /**
   * @description
   * Draw everything again on the next frame, whatever the canvases show: what the game view showed is lost,
   * or can be painted again
   */
  const repaint = (): void => {
    if (!disposed) {
      drawn = null;
      schedule();
    }
  };

  /**
   * @description
   * Draw everything again on the next frame, whatever the canvases show, once the interface font has arrived:
   * words drawn before it were drawn in another font. What draws the outlines had measured that other font too,
   * so it gives way to one that has measured nothing.
   */
  const redraw = (): void => {
    if (!disposed) {
      outlines = createOutlinePainter(theme);
      painter = createContentPainter(content, theme, outlines);
      repaint();
    }
  };

  /**
   * @description
   * Read the colors again, and draw everything with them on the next frame, once the page has another look
   */
  const recolor = (): void => {
    Object.assign(theme, readStageTheme());
    repaint();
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

  /**
   * @description
   * Make what paints the game view, once files of the game are known and what makes it is loaded, which it is then.
   * A browser without WebGL2 gives it nothing to paint with, and the view store is told so.
   */
  const prepareGame = (): void => {
    const painters = GAME_VIEW_PART.get();

    if (disposed || isPrepared || useGameStore.getState().game === null) {
      return;
    }

    if (painters === null) {
      void askForPart(GAME_VIEW_PART, "The game view", prepareGame).then(loaded => loaded !== null && prepareGame());

      return;
    }

    isPrepared = true;
    graphics = painters.createGamePainter(game, repaint);
    useViewStore.getState().setWebgl(graphics !== null);
    repaint();
  };

  const unsubscribes = [
    useGameStore.subscribe((state, previous) => state.game !== previous.game && prepareGame()),
    useDocumentStore.subscribe(schedule),
    useViewStore.subscribe(schedule),
    useSettingsStore.subscribe(schedule),
    useCursorStore.subscribe(schedule),
    useHoverStore.subscribe(schedule),
    useGuideStore.subscribe(schedule),
    useToolStore.subscribe(schedule),
    useGameStore.subscribe(schedule),
    usePictureStore.subscribe(schedule),
    useHudStore.subscribe(schedule),
    useLookStore.subscribe(recolor),
  ];

  prepareGame();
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

      graphics?.dispose();
      content.remove();
      game.remove();
      client.remove();
      overlay.remove();
    },
  };
}
