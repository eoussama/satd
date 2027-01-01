import { afterEach, describe, expect, it, vi } from "vitest";

import { getBesideOffset } from "./beside.helper.ts";



/**
 * @description
 * Make a button in a panel
 *
 * @param panel - Where the panel begins, in CSS pixels from the left of the window
 * @param left - Where the button does
 * @returns The button
 */
function makeOpener(panel: number, left: number): HTMLElement {
  const root = Object.assign(document.createElement("div"), { innerHTML: "<div><button></button></div>" });
  const button = root.querySelector("button")!;

  root.dataset.panel = "side";
  root.getBoundingClientRect = () => new DOMRect(panel, 0, 264, 900);
  button.getBoundingClientRect = () => new DOMRect(left, 0, 24, 24);

  return button;
}

describe("what opens beside a panel", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("dir");
    vi.restoreAllMocks();
  });

  it("should stand 8 pixels from it, wherever in the panel it is opened", () => {
    expect([1177, 1188, 1270, 1340].map(left => left - getBesideOffset(makeOpener(1176, left), 250))).toEqual([1168, 1168, 1168, 1168]);
  });

  it("should come nearer to what opens it where the window has no room beside the panel, and never lie over that", () => {
    expect(getBesideOffset(makeOpener(136, 230), 210)).toBe(12);
    expect(getBesideOffset(makeOpener(200, 290), 200)).toBe(78);
  });

  it("should stand as far from a panel at the left, on the other side of it", () => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(1440);

    // The button ends 24 pixels after its left, and the panel at 264.
    expect([12, 100, 230].map(left => left + 24 + getBesideOffset(makeOpener(0, left), 250, "right"))).toEqual([272, 272, 272]);

    vi.spyOn(window, "innerWidth", "get").mockReturnValue(400);
    expect(getBesideOffset(makeOpener(0, 100), 250, "right")).toBe(14);
  });

  it("should tell the side a line starts at from the way the editor runs", () => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(1440);
    document.documentElement.dir = "rtl";

    expect(100 + 24 + getBesideOffset(makeOpener(0, 100), 250)).toBe(272);
    expect(1270 - getBesideOffset(makeOpener(1176, 1270), 250, "inline-end")).toBe(1168);
  });

  it("should stand beside what opens it outside a panel, and while that is not there", () => {
    expect(getBesideOffset(document.createElement("button"), 200)).toBe(12);
    expect(getBesideOffset(null, 200)).toBe(12);
  });
});
