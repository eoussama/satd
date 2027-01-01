import type { createGamePainter } from "../stage/game-painter.helper.ts";

import { beforeEach, describe, expect, it, vi } from "vitest";



describe("the graphics of the preview", () => {
  const create = vi.fn<typeof createGamePainter>();
  let openGraphics: typeof import("./graphics.helper.ts").openGraphics;

  beforeEach(async () => {
    vi.resetModules();
    await import("@satd/language/english");
    create.mockReset().mockReturnValue({ paint: () => null, dispose: () => {} });
    ({ openGraphics } = await import("./graphics.helper.ts"));
  });

  it("should be made once and kept, so that the preview opens at once and the canvas of the editor keeps its own context", () => {
    const first = openGraphics(create, () => {});

    expect(first?.canvas).toBeInstanceOf(HTMLCanvasElement);
    expect(openGraphics(create, () => {})).toBe(first);
    expect(create).toHaveBeenCalledOnce();
  });

  it("should tell whoever opened them last that what they show is lost", () => {
    const [before, now] = [vi.fn(), vi.fn()];

    openGraphics(create, before);
    openGraphics(create, now);
    create.mock.calls[0]?.[1]();

    expect(before).not.toHaveBeenCalled();
    expect(now).toHaveBeenCalledOnce();
  });

  it("should give nothing where the browser gives nothing to paint with, and ask it again the next time", () => {
    create.mockReturnValueOnce(null);

    expect(openGraphics(create, () => {})).toBeNull();
    expect(openGraphics(create, () => {})).not.toBeNull();
  });
});
