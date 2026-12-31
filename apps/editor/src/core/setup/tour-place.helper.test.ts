import type { IRect } from "@satd/viewport";

import type { ITourStep } from "../types/tour.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { showHudPart } from "../hud/parts.helper.ts";
import { findPlace, isSamePlace, revealTargets, watchTargets } from "./tour-place.helper.ts";



const STEP: ITourStep = { target: "panel", side: "bottom", title: "The panel", text: "It is here.", otherwise: { target: "button", text: "This shows it." } };

let observed: Array<Element> = [];
let resize: () => void = () => {};

/**
 * @description
 * Put something on the page at a place
 *
 * @param name - What it says of itself to the tour, or null for a part of the editor
 * @param rect - Where it is and how large
 * @param parent - What it is in, the page unless given
 * @returns The element
 */
function put(name: string | null, rect: IRect, parent: Element = document.body): HTMLElement {
  const element = parent.appendChild(document.createElement("div"));

  if (name === null) {
    element.dataset.area = "bar";
  }
  else {
    element.dataset.tour = name;
  }

  element.getBoundingClientRect = () => new DOMRect(rect.x, rect.y, rect.width, rect.height);

  return element;
}

describe("where a step of the tour is on the page", () => {
  beforeEach(() => {
    observed = [];
    vi.stubGlobal("innerWidth", 1000);
    vi.stubGlobal("innerHeight", 600);
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: () => void) {
        resize = callback;
      }

      observe(element: Element): void {
        observed.push(element);
      }

      disconnect(): void {
        observed = [];
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("should be around all of what it points at that is in view", () => {
    put("panel", { x: 10, y: 20, width: 30, height: 40 });
    put("panel", { x: 50, y: 25, width: 30, height: 40 });
    put("panel", { x: 0, y: 0, width: 0, height: 0 });

    expect(findPlace(STEP)).toEqual({ pointer: STEP, frame: { x: 10, y: 20, width: 70, height: 45 } });
  });

  it("should go no further than the window and the part of the editor it is in, which scrolls", () => {
    const bar = put(null, { x: 0, y: 0, width: 200, height: 44 });

    put("panel", { x: 150, y: 8, width: 100, height: 28 }, bar);
    put("panel", { x: 300, y: 8, width: 100, height: 28 }, bar);

    expect(findPlace(STEP)?.frame).toEqual({ x: 150, y: 8, width: 50, height: 28 });

    document.body.replaceChildren();
    put("panel", { x: 900, y: 500, width: 300, height: 300 });

    expect(findPlace(STEP)?.frame).toEqual({ x: 900, y: 500, width: 100, height: 100 });
  });

  it("should be at what the step points at otherwise while the rest is not there, and nowhere with neither", () => {
    expect(findPlace(STEP)).toBeNull();

    put("button", { x: 500, y: 8, width: 28, height: 28 });

    expect(findPlace(STEP)).toEqual({ pointer: STEP.otherwise, frame: { x: 500, y: 8, width: 28, height: 28 } });
    expect(findPlace({ ...STEP, otherwise: undefined })).toBeNull();
  });

  it("should be the same as another only where it points at the same thing at the same place", () => {
    const place = { pointer: STEP, frame: { x: 1, y: 2, width: 3, height: 4 } };

    expect(isSamePlace(null, null)).toBe(true);
    expect(isSamePlace(place, null)).toBe(false);
    expect(isSamePlace(place, { ...place, frame: { ...place.frame } })).toBe(true);
    expect(isSamePlace(place, { ...place, frame: { ...place.frame, width: 5 } })).toBe(false);
    expect(isSamePlace(place, { ...place, pointer: STEP.otherwise! })).toBe(false);
  });

  it("should have what it points at scrolled into view, by no more than that takes", () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});

    put("panel", { x: 0, y: 0, width: 10, height: 10 });
    put("button", { x: 0, y: 0, width: 10, height: 10 });
    revealTargets(STEP);

    expect(scroll).toHaveBeenCalledExactlyOnceWith({ block: "nearest", inline: "nearest" });
    expect(scroll.mock.contexts).toEqual([document.querySelector("[data-tour=panel]")]);

    document.querySelector("[data-tour=panel]")?.remove();
    revealTargets(STEP);

    expect(scroll.mock.contexts.at(-1)).toBe(document.querySelector("[data-tour=button]"));
  });

  it("should be told of once in the next frame, whatever moves it and however often, until nobody listens", async () => {
    const onMove = vi.fn();
    const bar = put(null, { x: 0, y: 0, width: 200, height: 44 });
    const beside = put("other", { x: 0, y: 0, width: 10, height: 10 }, bar);
    const button = put("button", { x: 20, y: 0, width: 10, height: 10 }, bar);
    const stop = watchTargets(STEP, onMove);

    expect(new Set(observed)).toEqual(new Set([bar, beside, button]));
    expect(observed).toHaveLength(3);

    resize();
    window.dispatchEvent(new Event("resize"));
    bar.dispatchEvent(new Event("scroll"));
    showHudPart("map", true);

    expect(onMove).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(onMove).toHaveBeenCalledOnce());

    // What came to the page since is watched as well, and what was there not twice.
    const panel = put("panel", { x: 0, y: 0, width: 10, height: 10 }, bar);

    resize();
    await vi.waitFor(() => expect(onMove).toHaveBeenCalledTimes(2));

    expect(observed.slice(3)).toEqual([panel]);

    stop();
    window.dispatchEvent(new Event("resize"));
    showHudPart("map", false);
    await new Promise(resolve => requestAnimationFrame(resolve));

    expect(onMove).toHaveBeenCalledTimes(2);
    expect(observed).toEqual([]);
  });
});
