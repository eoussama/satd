import type { TNullable } from "@eoussama/core";

import type { IContextCall } from "../../test/context.ts";
import type { IRenderer } from "../types/renderer.type.ts";

import { createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { getRecording } from "../../test/context.ts";
import { addTextDraw, renameDocument } from "../document/document.helper.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { createRenderer } from "./renderer.helper.ts";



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
function canvas(layer: "content" | "overlay"): HTMLCanvasElement {
  return container.querySelector<HTMLCanvasElement>(`canvas[data-layer="${layer}"]`)!;
}

/**
 * @description
 * Read what was drawn on a canvas of the stage so far
 *
 * @param layer - What the canvas is for
 * @returns The calls made on its context
 */
function drawn(layer: "content" | "overlay"): Array<IContextCall> {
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

describe("the renderer of the stage", () => {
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
    it("should put two canvases in the stage, the overlay over the content", () => {
      expect([...container.children]).toEqual([canvas("content"), canvas("overlay")]);
    });

    it("should name the content the game's screen, and keep the overlay from readers and from the pointer", () => {
      expect(canvas("content").getAttribute("role")).toBe("img");
      expect(canvas("content").getAttribute("aria-label")).toBe("Game screen");
      expect(canvas("overlay").getAttribute("aria-hidden")).toBe("true");
      expect(canvas("overlay").classList.contains("pointer-events-none")).toBe(true);
    });

    it("should size both canvases to the device pixels of the stage, as the browser measured them", () => {
      vi.stubGlobal("devicePixelRatio", 1.5);

      // 943.5 pixels are 1415.25 of the display's: the browser knows whether the stage covers 1415 or 1416 of them.
      observer().measure(943.5, 834, [1416, 1251]);

      expect([canvas("content").width, canvas("content").height]).toEqual([1416, 1251]);
      expect([canvas("overlay").width, canvas("overlay").height]).toEqual([1416, 1251]);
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

      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", text: "San Andreas" })));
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

      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", text: "San Andreas" })));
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
