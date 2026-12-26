import { describe, expect, it, vi } from "vitest";

import { openGraphics } from "./graphics.helper.ts";



describe("the graphics of the preview", () => {
  it("should paint on one canvas however often the preview opens, for the canvas of the editor to keep its own context", () => {
    const create = vi.fn(() => ({ paint: () => null, dispose: () => {} }));
    const first = openGraphics(create, () => {});
    const second = openGraphics(create, () => {});

    expect(first?.canvas).toBeInstanceOf(HTMLCanvasElement);
    expect(second?.canvas).toBe(first?.canvas);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("should give nothing where the browser gives nothing to paint with, and ask a canvas of its own the next time", () => {
    const kept = openGraphics(() => ({ paint: () => null, dispose: () => {} }), () => {})?.canvas;

    expect(openGraphics(() => null, () => {})).toBeNull();
    expect(openGraphics(() => ({ paint: () => null, dispose: () => {} }), () => {})?.canvas).not.toBe(kept);
  });
});
