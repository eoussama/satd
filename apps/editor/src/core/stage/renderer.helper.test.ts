import type { TNullable } from "@eoussama/core";
import type { ISpritePicture } from "@satd/raster";

import type { IContextCall } from "../../test/context.ts";
import type { IFakeGl } from "../../test/webgl.ts";
import type { IHudImage } from "../types/hud.type.ts";
import type { IRenderer } from "../types/renderer.type.ts";

import { EHudPart } from "@satd/hud";
import { createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useHudStore } from "../../state/hud.state.ts";
import { useLookStore } from "../../state/look.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { getRecording, giveWebgl } from "../../test/context.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { recordToasts } from "../../test/toasts.ts";
import { createFakeGl } from "../../test/webgl.ts";
import { GAME_VIEW_PART } from "../consts/part.const.ts";
import { addTextDraw, renameDocument } from "../document/document.helper.ts";
import { ELook } from "../enums/look.enum.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { TEXTURES } from "../game/textures.helper.ts";
import { createRenderer } from "./renderer.helper.ts";



// The textures the page holds are none, and nothing is asked of a worker: what the game view paints is not looked at here.
vi.mock("../game/textures.helper.ts", () => ({
  TEXTURES: { sheets: new Map(), sprites: new Map([["hud:radardisc", { width: 2, height: 2, pixels: new Uint8Array(16), hasAlpha: true }]]), previews: new Map(), buttons: new Map() },
  requestTextures: vi.fn(),
}));



/**
 * @description
 * What stands in for the browser's ResizeObserver: it measures nothing by itself, and tells what a test has it tell
 */
class FakeResizeObserver {
  static instances: Array<FakeResizeObserver> = [];
  static refusesDevicePixels = false;

  readonly observed: Array<ResizeObserverOptions | undefined> = [];
  readonly callback: ResizeObserverCallback;
  disconnected = false;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }

  observe(_: Element, options?: ResizeObserverOptions): void {
    if (FakeResizeObserver.refusesDevicePixels && options?.box === "device-pixel-content-box") {
      throw new TypeError("The provided value 'device-pixel-content-box' is not a valid enum value");
    }

    this.observed.push(options);
  }

  disconnect(): void {
    this.disconnected = true;
  }

  /**
   * @description
   * Tell the renderer the stage was measured
   *
   * @param width - The width of the stage, in CSS pixels
   * @param height - The height of the stage, in CSS pixels
   * @param device - What the browser says the stage measures in device pixels, or null for a browser that does not say
   */
  measure(width: number, height: number, device: TNullable<[width: number, height: number]> = [width, height]): void {
    const entry = {
      contentRect: { width, height },
      devicePixelContentBoxSize: device === null ? undefined : [{ inlineSize: device[0], blockSize: device[1] }],
    };

    this.callback([entry as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
  }
}

/**
 * @description
 * What stands in for the answer of the browser to a media query: it changes when a test has it change
 */
class FakeMediaQueryList {
  static instances: Array<FakeMediaQueryList> = [];

  readonly media: string;
  readonly listeners = new Set<() => void>();

  constructor(media: string) {
    this.media = media;
    FakeMediaQueryList.instances.push(this);
  }

  addEventListener(_: string, listener: () => void): void {
    this.listeners.add(listener);
  }

  removeEventListener(_: string, listener: () => void): void {
    this.listeners.delete(listener);
  }

  /**
   * @description
   * Tell whoever listens that the answer changed, each of them once as they asked
   */
  change(): void {
    const due = [...this.listeners];

    this.listeners.clear();
    due.forEach(listener => listener());
  }
}

let container: HTMLElement;
let renderer: IRenderer;
let frames: Array<FrameRequestCallback>;

/**
 * @description
 * Find the observer the renderer made
 *
 * @returns The observer
 */
function observer(): FakeResizeObserver {
  return FakeResizeObserver.instances.at(-1)!;
}

/**
 * @description
 * Find a canvas of the stage
 *
 * @param layer - What the canvas is for
 * @returns The canvas
 */
function canvas(layer: "client" | "content" | "game" | "overlay"): HTMLCanvasElement {
  return container.querySelector<HTMLCanvasElement>(`canvas[data-layer="${layer}"]`)!;
}

/**
 * @description
 * Read what was drawn on a canvas of the stage so far
 *
 * @param layer - What the canvas is for
 * @returns The calls made on its context
 */
function drawn(layer: "client" | "content" | "overlay"): Array<IContextCall> {
  return getRecording(canvas(layer)).calls;
}

/**
 * @description
 * Run the animation frames that were asked for, as the browser does before it paints
 */
function runFrames(): void {
  const due = frames.splice(0);

  due.forEach(frame => frame(0));
}

/**
 * @description
 * Forget what was drawn so far, to tell what a change draws
 */
function forget(): void {
  drawn("content").length = 0;
  drawn("overlay").length = 0;
}

/**
 * @description
 * Read the words that were drawn on a canvas of the stage so far, such as the names of the TextDraws that are outlined there
 *
 * @param layer - What the canvas is for
 * @returns What each text that was drawn says
 */
function words(layer: "content" | "overlay"): Array<unknown> {
  return drawn(layer).filter(call => call.method === "fillText").map(call => call.args[0]);
}

describe("the renderer of the stage", () => {
  beforeAll(async () => void await GAME_VIEW_PART.load());

  beforeEach(() => {
    frames = [];
    FakeResizeObserver.instances = [];
    FakeResizeObserver.refusesDevicePixels = false;
    FakeMediaQueryList.instances = [];
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    vi.stubGlobal("matchMedia", (media: string) => new FakeMediaQueryList(media));
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
    vi.stubGlobal("cancelAnimationFrame", (id: number) => void frames.splice(id - 1, 1));
    container = document.body.appendChild(document.createElement("main"));
    container.getBoundingClientRect = () => new DOMRect(248, 41, 944, 834);
    renderer = createRenderer(container);
  });

  afterEach(() => {
    renderer.dispose();
    container.remove();
    vi.unstubAllGlobals();
  });

  describe("its canvases", () => {
    it("should put four canvases in the stage: the game view over the content, what SA-MP shows over that, and the overlay over all", () => {
      expect([...container.children]).toEqual([canvas("content"), canvas("game"), canvas("client"), canvas("overlay")]);
    });

    it("should name the content the game's screen, and keep what lies over it from readers and from the pointer", () => {
      expect(canvas("content").getAttribute("role")).toBe("img");
      expect(canvas("content").getAttribute("aria-label")).toBe("Game screen");

      for (const layer of ["game", "client", "overlay"] as const) {
        expect(canvas(layer).getAttribute("aria-hidden")).toBe("true");
        expect(canvas(layer).classList.contains("pointer-events-none")).toBe(true);
      }
    });

    it("should size every canvas to the device pixels of the stage, as the browser measured them", () => {
      vi.stubGlobal("devicePixelRatio", 1.5);

      // 943.5 pixels are 1415.25 of the display's: the browser knows whether the stage covers 1415 or 1416 of them.
      observer().measure(943.5, 834, [1416, 1251]);

      for (const layer of ["content", "game", "overlay"] as const) {
        expect([canvas(layer).width, canvas(layer).height]).toEqual([1416, 1251]);
      }
    });

    it("should give what SA-MP shows a canvas with pixels only while any of it shows, and never draw it for a drag", () => {
      const chat: IHudImage = { part: EHudPart.CHAT, isOver: true, rect: { x: 45, y: 10, width: 300, height: 200 }, image: document.createElement("canvas") };
      const health: IHudImage = { ...chat, part: EHudPart.HEALTH, isOver: false };
      const countPictures = (layer: "client" | "content"): number => drawn(layer).filter(call => call.method === "drawImage").length;

      observer().measure(944, 834);

      expect([canvas("client").width, canvas("client").height]).toEqual([0, 0]);

      useHudStore.getState().show([health, chat]);
      runFrames();

      expect([canvas("client").width, canvas("client").height]).toEqual([944, 834]);
      expect([countPictures("content"), countPictures("client")]).toEqual([1, 1]);

      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "a", text: "a" })));
      runFrames();

      expect([countPictures("content"), countPictures("client")]).toEqual([2, 1]);

      useHudStore.getState().show([]);
      runFrames();

      expect([canvas("client").width, canvas("client").height]).toEqual([0, 0]);
    });

    it("should ask the browser to measure the stage in device pixels", () => {
      expect(observer().observed).toEqual([{ box: "device-pixel-content-box" }]);
    });

    it("should measure in CSS pixels, scaled by the pixel ratio, in a browser that does not measure in device pixels", () => {
      renderer.dispose();
      FakeResizeObserver.refusesDevicePixels = true;
      vi.stubGlobal("devicePixelRatio", 2);
      renderer = createRenderer(container);

      observer().measure(944.4, 834, null);

      expect(observer().observed).toEqual([undefined]);
      expect([canvas("content").width, canvas("content").height]).toEqual([1889, 1668]);
    });

    it("should not believe device pixels that are CSS pixels, as a browser that stands in for another display measures", () => {
      vi.stubGlobal("devicePixelRatio", 2);

      observer().measure(944, 834, [944, 834]);

      expect([canvas("content").width, canvas("content").height]).toEqual([1888, 1668]);
    });

    it("should draw as many device pixels to a pixel as the display has", () => {
      vi.stubGlobal("devicePixelRatio", 2);

      observer().measure(944, 834, [1888, 1668]);

      // The rulers are 20 pixels thick, which are 40 of this display's.
      expect(drawn("overlay").find(call => call.method === "fillRect")?.args).toEqual([0, 0, 1888, 40]);
    });

    it("should size and draw both canvases again when the display gives a pixel more device pixels, though the stage is as large", () => {
      observer().measure(944, 834);
      forget();

      // The window is moved to a display twice as dense: nothing measures the stage again, which is as large as it was.
      vi.stubGlobal("devicePixelRatio", 2);
      FakeMediaQueryList.instances.at(-1)?.change();

      expect([canvas("content").width, canvas("content").height]).toEqual([1888, 1668]);
      expect([canvas("overlay").width, canvas("overlay").height]).toEqual([1888, 1668]);
      expect(drawn("content").find(call => call.method === "fillRect")?.args).toEqual([0, 0, 1888, 1668]);
      expect(drawn("overlay").find(call => call.method === "fillRect")?.args).toEqual([0, 0, 1888, 40]);
      expect(frames).toHaveLength(0);
    });

    it("should size the canvases again in the first frame drawn after the display changed, where the browser told of no change", () => {
      observer().measure(944, 834);
      vi.stubGlobal("devicePixelRatio", 2);
      forget();

      // Nothing the canvases show changes with snapping, and a frame is asked for all the same: they are not sharp anymore.
      useViewStore.getState().toggleOption(EViewOption.SNAPPING);

      expect(frames).toHaveLength(1);

      runFrames();

      expect([canvas("content").width, canvas("overlay").width]).toEqual([1888, 1888]);
      expect(drawn("content").find(call => call.method === "fillRect")?.args).toEqual([0, 0, 1888, 1668]);
      expect(drawn("overlay").find(call => call.method === "fillRect")?.args).toEqual([0, 0, 1888, 40]);

      // Sized for the display as it is, they ask for nothing more.
      useViewStore.getState().toggleOption(EViewOption.SNAPPING);

      expect(frames).toHaveLength(0);
    });

    it("should listen for the display to change from the density it has, and again from the next after each change", () => {
      expect(FakeMediaQueryList.instances.map(query => query.media)).toEqual(["(resolution: 1dppx)"]);

      vi.stubGlobal("devicePixelRatio", 1.5);
      FakeMediaQueryList.instances.at(-1)?.change();

      expect(FakeMediaQueryList.instances.map(query => query.media)).toEqual(["(resolution: 1dppx)", "(resolution: 1.5dppx)"]);
      expect(FakeMediaQueryList.instances.map(query => query.listeners.size)).toEqual([0, 1]);
    });

    it("should tell the view store where the stage is and how large, which fits the camera the first time", () => {
      observer().measure(944, 834);

      expect(useViewStore.getState().stage).toEqual({ x: 248, y: 41, width: 944, height: 834 });
      expect(useViewStore.getState().camera.zoom).toBeCloseTo(860 / 1920, 6);
    });
  });

  describe("drawing", () => {
    it("should draw nothing before the stage is measured", () => {
      useViewStore.getState().panBy({ x: 10, y: 10 });

      expect(frames).toHaveLength(0);
      expect(drawn("content")).toHaveLength(0);
      expect(drawn("overlay")).toHaveLength(0);
    });

    it("should draw both canvases at once when the stage is measured, without waiting for a frame", () => {
      observer().measure(944, 834);

      expect(drawn("content").some(call => call.method === "fillRect")).toBe(true);
      expect(drawn("overlay").some(call => call.method === "clearRect")).toBe(true);
      expect(frames).toHaveLength(0);
    });

    it("should draw the game's screen where the fitted camera shows it", () => {
      observer().measure(944, 834);

      const screen = drawn("content").filter(call => call.method === "fillRect")[2];

      expect(screen?.args).toEqual([52, 185, 860, 484]);
    });

    it("should ask for nothing while nothing changes", () => {
      observer().measure(944, 834);

      expect(frames).toHaveLength(0);
    });

    it("should draw both canvases on the next frame after the camera moved, and not before", () => {
      observer().measure(944, 834);
      forget();

      useViewStore.getState().panBy({ x: 40, y: 0 });

      expect(frames).toHaveLength(1);
      expect(drawn("content")).toHaveLength(0);

      runFrames();

      expect(drawn("content").length).toBeGreaterThan(0);
      expect(drawn("overlay").length).toBeGreaterThan(0);
    });

    it("should draw once for however many changes a frame holds", () => {
      observer().measure(944, 834);
      forget();

      for (let step = 0; step < 20; step++) {
        useViewStore.getState().panBy({ x: 3, y: 1 });
      }

      useViewStore.getState().zoomIn();

      expect(frames).toHaveLength(1);

      runFrames();

      expect(drawn("overlay").filter(call => call.method === "clearRect")).toHaveLength(1);
      expect(frames).toHaveLength(0);
    });

    it("should draw the content alone when the TextDraws change", () => {
      observer().measure(944, 834);
      forget();

      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", text: "San Andreas", position: { x: 100, y: 100 } })));
      runFrames();

      expect(drawn("content").some(call => call.method === "fillText" && call.args[0] === "A")).toBe(true);
      expect(drawn("overlay")).toHaveLength(0);
    });

    it("should draw the overlay alone when the pointer moves over the rulers' stage", () => {
      observer().measure(944, 834);
      forget();

      useCursorStore.getState().move({ x: 300, y: 200 });
      runFrames();

      expect(drawn("overlay").length).toBeGreaterThan(0);
      expect(drawn("content")).toHaveLength(0);
    });

    it("should draw the overlay alone when the grid or the rulers come or go", () => {
      observer().measure(944, 834);
      forget();

      useViewStore.getState().toggleOption(EViewOption.GRID);
      runFrames();

      expect(drawn("overlay").length).toBeGreaterThan(0);
      expect(drawn("content")).toHaveLength(0);
    });

    it("should draw the overlay alone when the settings have the rulers count in other units, and nothing for another setting", () => {
      observer().measure(944, 834);
      forget();

      useSettingsStore.getState().setCanvas({ rulerUnit: ERulerUnit.PIXELS });
      runFrames();

      expect(drawn("overlay").length).toBeGreaterThan(0);
      expect(drawn("content")).toHaveLength(0);

      forget();
      useSettingsStore.getState().setCanvas({ nudge: 4 });
      runFrames();

      expect(drawn("overlay")).toHaveLength(0);
    });

    it("should draw the overlay alone when a TextDraw is selected, or pointed at", () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      observer().measure(944, 834);
      forget();

      useDocumentStore.getState().select(["a"]);
      runFrames();

      expect(drawn("overlay").length).toBeGreaterThan(0);
      expect(drawn("content")).toHaveLength(0);

      forget();
      useHoverStore.getState().hover("a");
      runFrames();

      expect(drawn("overlay").length).toBeGreaterThan(0);
      expect(drawn("content")).toHaveLength(0);
    });

    it("should draw the content again without a TextDraw that is hidden in the editor", () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", text: "San Andreas" })));
      observer().measure(944, 834);
      forget();

      useDocumentStore.getState().setHidden(["a"], true);
      runFrames();

      expect(drawn("content").length).toBeGreaterThan(0);
      expect(drawn("content").some(call => call.method === "fillText" && call.args[0] === "A")).toBe(false);
      expect(drawn("overlay")).toHaveLength(0);
    });

    it("should ask for no frame for what neither canvas shows", () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      observer().measure(944, 834);
      forget();

      useDocumentStore.getState().setLocked(["a"], true);
      useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer"));
      useViewStore.getState().toggleOption(EViewOption.SNAPPING);
      useViewStore.getState().toggleHand();
      useViewStore.getState().setGridSize(32);

      expect(frames).toHaveLength(0);
    });

    it("should ask for no frame when the pointer moves while the rulers are hidden", () => {
      observer().measure(944, 834);
      useViewStore.getState().toggleOption(EViewOption.RULERS);
      runFrames();
      forget();

      useCursorStore.getState().move({ x: 300, y: 200 });

      expect(frames).toHaveLength(0);
    });

    it("should draw nothing in the frame it asked for when the change was taken back before it came", () => {
      observer().measure(944, 834);
      useViewStore.getState().toggleOption(EViewOption.GRID);
      useViewStore.getState().toggleOption(EViewOption.GRID);
      forget();
      runFrames();

      expect(drawn("content")).toHaveLength(0);
      expect(drawn("overlay")).toHaveLength(0);
    });

    it("should draw both canvases again once the interface font has arrived, with every word measured afresh", async () => {
      let arrive = (): void => {};
      const fonts = { ready: new Promise<void>(resolve => void (arrive = resolve)) };
      const measured = (): number => drawn("content").filter(call => call.method === "measureText").length;

      renderer.dispose();
      Object.defineProperty(document, "fonts", { value: fonts, configurable: true });
      renderer = createRenderer(container);
      Reflect.deleteProperty(document, "fonts");

      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", text: "San Andreas", position: { x: 100, y: 100 } })));
      observer().measure(944, 834);

      // The letters were measured in the font that stood in.
      const before = measured();

      expect(before).toBeGreaterThan(0);

      forget();
      arrive();
      await fonts.ready;
      runFrames();

      expect(measured()).toBe(before);
      expect(drawn("content").some(call => call.method === "fillText" && call.args[0] === "A")).toBe(true);
      expect(drawn("overlay").filter(call => call.method === "clearRect")).toHaveLength(1);
    });

    it("should draw both canvases again in the next frame when the look of the editor changes, with its colors and nothing measured afresh", () => {
      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "Title", text: "Hello" })] }));
      observer().measure(944, 834);
      forget();
      document.documentElement.style.setProperty("--surround", "#dfe3ee");
      document.documentElement.style.setProperty("--panel", "#f7f8fc");
      useLookStore.getState().take(ELook.LIGHT);

      expect(frames).toHaveLength(1);
      expect(drawn("content")).toHaveLength(0);

      runFrames();

      expect(drawn("content").find(call => call.method === "fillRect")?.state.fillStyle).toBe("#dfe3ee");
      expect(drawn("overlay").find(call => call.method === "fillRect")?.state.fillStyle).toBe("#f7f8fc");
      expect(drawn("content").some(call => call.method === "measureText")).toBe(false);
      document.documentElement.removeAttribute("style");
    });

    it("should draw both canvases again, at once, when the stage changes size", () => {
      observer().measure(944, 834);
      useViewStore.getState().panBy({ x: 40, y: 0 });
      forget();

      observer().measure(1192, 834);

      expect([canvas("content").width, canvas("overlay").width]).toEqual([1192, 1192]);
      expect(drawn("content").length).toBeGreaterThan(0);
      expect(drawn("overlay").length).toBeGreaterThan(0);
      expect(frames).toHaveLength(0);
    });
  });

  describe("the game view", () => {
    const sprite = createTextDraw({ id: "s", name: "Logo", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 10, y: 10 }, textSize: { x: 20, y: 20 } });
    const preview = createTextDraw({ id: "p", name: "Car", font: EFont.PREVIEW, position: { x: 50, y: 50 }, textSize: { x: 20, y: 20 } });
    let fake: IFakeGl;

    /**
     * @description
     * Make the stage anew in a browser that paints with WebGL2, with files of the game known
     */
    function recreate(): void {
      renderer.dispose();
      fake = createFakeGl();
      giveWebgl(fake.gl);
      useGameStore.getState().take(TEST_REPORT);
      renderer = createRenderer(container);
      observer().measure(944, 834);
      forget();
      fake.calls.length = 0;
    }

    /**
     * @description
     * Count the calls of one function made on the graphics card so far
     *
     * @param name - The function
     * @returns How many times it was called
     */
    function count(name: string): number {
      return fake.calls.filter(call => call.name === name).length;
    }

    it("should tell the view store that there is no WebGL2 in a browser that gives none, and show the document in outline", () => {
      useGameStore.getState().take(TEST_REPORT);
      useDocumentStore.getState().change("Add", document => addTextDraw(document, sprite));
      observer().measure(944, 834);

      expect(useViewStore.getState().webgl).toBe(false);
      expect(canvas("game").style.visibility).toBe("hidden");
      expect(words("content")).toContain("Logo");
    });

    it("should stay in outline while nothing is known of the game, though the browser paints with WebGL2", () => {
      renderer.dispose();
      giveWebgl(createFakeGl().gl);
      renderer = createRenderer(container);
      observer().measure(944, 834);

      expect(useViewStore.getState().webgl).toBe(true);
      expect(canvas("game").style.visibility).toBe("hidden");
    });

    it("should make what paints it once files of the game are known, when what makes it was not loaded by then", async () => {
      let arrive: () => void = () => {};
      const painters = GAME_VIEW_PART.get();
      const get = vi.spyOn(GAME_VIEW_PART, "get").mockReturnValue(null);
      const load = vi.spyOn(GAME_VIEW_PART, "load").mockReturnValue(new Promise(resolve => void (arrive = () => {
        get.mockReturnValue(painters);
        resolve([null, painters!]);
      })));

      renderer.dispose();
      fake = createFakeGl();
      giveWebgl(fake.gl);
      renderer = createRenderer(container);
      observer().measure(944, 834);

      expect(load).not.toHaveBeenCalled();

      useDocumentStore.getState().change("Add", document => addTextDraw(document, sprite));
      useGameStore.getState().take(TEST_REPORT);
      runFrames();

      expect(load).toHaveBeenCalledOnce();
      expect(canvas("game").style.visibility).toBe("hidden");
      expect(words("content")).toContain("Logo");

      arrive();
      await vi.waitFor(() => expect(frames).not.toHaveLength(0));
      runFrames();

      expect(canvas("game").style.visibility).toBe("visible");
      expect(useViewStore.getState().painting).toBe(true);

      get.mockRestore();
      load.mockRestore();
    });

    it("should make it once it could be loaded after all, when the user has it try again", async () => {
      const painters = GAME_VIEW_PART.get();
      const get = vi.spyOn(GAME_VIEW_PART, "get").mockReturnValue(null);
      const load = vi.spyOn(GAME_VIEW_PART, "load").mockResolvedValueOnce([new PartError(EPartFailure.UNREACHED), null]);
      const { toasts, stop } = recordToasts();

      renderer.dispose();
      fake = createFakeGl();
      giveWebgl(fake.gl);
      renderer = createRenderer(container);
      observer().measure(944, 834);
      useDocumentStore.getState().change("Add", document => addTextDraw(document, sprite));
      useGameStore.getState().take(TEST_REPORT);

      await vi.waitFor(() => expect(toasts.map(toast => toast.description)).toEqual(["The game view could not be loaded. Check the connection and try again."]));

      get.mockReturnValue(painters);
      toasts[0]?.actionProps?.onClick();
      runFrames();

      expect(canvas("game").style.visibility).toBe("visible");

      stop();
      get.mockRestore();
      load.mockRestore();
    });

    it("should have the browser show the pixels of the game view as they are, never two of them blended into one", () => {
      expect(canvas("game").style.imageRendering).toBe("pixelated");
    });

    it("should show the game view once files of the game are known, and leave the TextDraws to it", () => {
      recreate();
      useDocumentStore.getState().change("Add", document => addTextDraw(document, sprite));
      runFrames();

      expect(canvas("game").style.visibility).toBe("visible");
      expect(count("drawArraysInstanced")).toBeGreaterThan(0);
      expect(words("content")).not.toContain("Logo");
    });

    it("should only show the game's screen again when the camera moves, and paint no TextDraw", () => {
      recreate();
      useDocumentStore.getState().change("Add", document => addTextDraw(document, sprite));
      runFrames();

      const painted = count("drawArraysInstanced");
      const shown = count("drawArrays");

      useViewStore.getState().panBy({ x: 40, y: 0 });
      runFrames();

      expect(count("drawArraysInstanced")).toBe(painted);
      expect(count("drawArrays")).toBe(shown + 1);
    });

    it("should outline on the overlay the TextDraws the game view has no pixels for", () => {
      recreate();
      useDocumentStore.getState().change("Add", document => addTextDraw(addTextDraw(document, sprite), preview));
      runFrames();

      expect(words("overlay")).toContain("Car");
      expect(words("overlay")).not.toContain("Logo");
    });

    it("should paint again once textures of the game arrive", () => {
      recreate();
      useDocumentStore.getState().change("Add", document => addTextDraw(document, sprite));
      runFrames();

      const painted = count("drawArraysInstanced");

      // The picture of the sprite is another one now, as when the user points the editor at other files.
      (TEXTURES.sprites as Map<string, ISpritePicture>).set("hud:radardisc", { width: 2, height: 2, pixels: new Uint8Array(16), hasAlpha: true });
      useGameStore.getState().bump();
      runFrames();

      expect(count("drawArraysInstanced")).toBeGreaterThan(painted);
    });

    it("should switch to the outline view and back as the user chooses", () => {
      recreate();
      useDocumentStore.getState().change("Add", document => addTextDraw(document, sprite));
      runFrames();
      useViewStore.getState().toggleOption(EViewOption.OUTLINE);
      runFrames();

      expect(canvas("game").style.visibility).toBe("hidden");
      expect(words("content")).toContain("Logo");

      useViewStore.getState().toggleOption(EViewOption.OUTLINE);
      runFrames();

      expect(canvas("game").style.visibility).toBe("visible");
    });

    it("should show the document in outline while the browser has taken the context away, and the game view again once it is back", () => {
      recreate();
      useDocumentStore.getState().change("Add", document => addTextDraw(document, sprite));
      runFrames();
      fake.lost = true;
      canvas("game").dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
      runFrames();

      expect(canvas("game").style.visibility).toBe("hidden");
      expect(words("content")).toContain("Logo");
      expect(useViewStore.getState().painting).toBe(false);

      fake.lost = false;
      canvas("game").dispatchEvent(new Event("webglcontextrestored"));
      runFrames();

      expect(canvas("game").style.visibility).toBe("visible");
      expect(useViewStore.getState().painting).toBe(true);
    });
  });

  describe("disposing", () => {
    it("should take its canvases out of the stage", () => {
      renderer.dispose();

      expect(container.children).toHaveLength(0);
    });

    it("should stop measuring the stage and listening to the stores", () => {
      observer().measure(944, 834);
      renderer.dispose();

      useViewStore.getState().panBy({ x: 40, y: 0 });
      useCursorStore.getState().move({ x: 1, y: 1 });

      expect(observer().disconnected).toBe(true);
      expect(frames).toHaveLength(0);
    });

    it("should stop listening for the display to change", () => {
      observer().measure(944, 834);
      renderer.dispose();

      expect(FakeMediaQueryList.instances.at(-1)?.listeners.size).toBe(0);
    });

    it("should give up the frame it had asked for", () => {
      observer().measure(944, 834);
      useViewStore.getState().panBy({ x: 40, y: 0 });

      expect(frames).toHaveLength(1);

      renderer.dispose();

      expect(frames).toHaveLength(0);
    });
  });
});
