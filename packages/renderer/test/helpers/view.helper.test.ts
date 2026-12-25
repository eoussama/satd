import type { IRenderer } from "../../src/types/renderer.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";
import type { IView } from "../../src/types/view.type.ts";
import type { IContextDouble } from "../doubles/context.double.ts";

import { invariant, isDefined } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";
import { createRenderer, disposeRenderer } from "../../src/helpers/renderer.helper.ts";
import { createScreen, disposeScreen } from "../../src/helpers/screen.helper.ts";
import { drawView, toCanvasColor } from "../../src/helpers/view.helper.ts";
import { callsOf, createContextDouble } from "../doubles/context.double.ts";



/**
 * @description
 * Make a renderer on a context that stands in for a real one, whose canvas is 480 by 270 device pixels,
 * with a screen of 96 by 64, and forget the calls that made them
 *
 * @returns The context, the renderer and the screen
 */
function setUp(): { double: IContextDouble; renderer: IRenderer; screen: IScreen } {
  const double = createContextDouble();
  const [, renderer] = createRenderer(double.gl);

  invariant(isDefined(renderer), "the renderer is created");

  const [, screen] = createScreen(renderer, 96, 64);

  invariant(isDefined(screen), "the screen is created");

  double.buffer = [480, 270];
  double.calls.length = 0;

  return { double, renderer, screen };
}

/**
 * @description
 * Make a view of one screen that covers as many world units as it has pixels, from the origin of the world,
 * through a viewport of 480 by 270 screen pixels
 *
 * @param screen - The screen
 * @param view - What differs from a camera at the origin at 100%, a dark background, no checkerboard and no grid
 * @returns The view
 */
function viewOf(screen: IScreen, view: Partial<IView> = {}): IView {
  return {
    camera: { x: 0, y: 0, zoom: 1 },
    viewport: { width: 480, height: 270 },
    background: 0x101418FF,
    layers: [{ screen, rect: { x: 0, y: 0, width: screen.width, height: screen.height } }],
    checkerboard: null,
    grid: null,
    ...view,
  };
}

describe("toCanvasColor", () => {
  it("should give the channels of an opaque color from 0 to 1", () => {
    expect(toCanvasColor(0xFF000AFF)).toEqual([1, 0, 10 / 255, 1]);
    expect(toCanvasColor(0xFFFFFFFF)).toEqual([1, 1, 1, 1]);
  });

  it("should multiply the red, the green and the blue by the alpha, rounded as a surface rounds them", () => {
    // At an alpha of 128, 255 becomes 128, 128 becomes 64.25 and 1 becomes 0.5, which goes up.
    expect(toCanvasColor(0xFF800180)).toEqual([128 / 255, 64 / 255, 1 / 255, 128 / 255]);
  });

  it("should give nothing for a color with no alpha", () => {
    expect(toCanvasColor(0xFFFFFF00)).toEqual([0, 0, 0, 0]);
  });
});

describe("drawView", () => {
  it("should draw to the canvas, through a viewport of the size its drawing buffer has", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;

    expect(drawView(renderer, viewOf(screen))).toBeNull();
    expect(callsOf(double, "bindFramebuffer")).toEqual([[gl.FRAMEBUFFER, null]]);
    expect(callsOf(double, "viewport")).toEqual([[0, 0, 480, 270]]);
    expect(callsOf(double, "uniform2i").at(0)).toEqual([{ uniform: "u_canvas" }, 480, 270]);
  });

  it("should fill the canvas with the background, then lay each screen over it by its alpha", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;

    drawView(renderer, viewOf(screen, { background: 0x3A506BFF }));

    expect(callsOf(double, "clearColor")).toEqual([[0x3A / 255, 0x50 / 255, 0x6B / 255, 1]]);
    expect(callsOf(double, "clear")).toEqual([[gl.COLOR_BUFFER_BIT]]);
    expect(callsOf(double, "enable")).toEqual([[gl.BLEND]]);
    expect(callsOf(double, "blendFunc")).toEqual([[gl.ONE, gl.ONE_MINUS_SRC_ALPHA]]);
    expect(callsOf(double, "disable").map(([what]) => what)).toContain(gl.DITHER);
  });

  it("should take one draw call a screen, and read the screen from its texture", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;

    drawView(renderer, viewOf(screen));

    expect(callsOf(double, "bindTexture")).toEqual([[gl.TEXTURE_2D, screen.target?.texture]]);
    expect(callsOf(double, "drawArrays")).toEqual([[gl.TRIANGLE_STRIP, 0, 4]]);
  });

  it("should tell the graphics card where the screen lands and how each device pixel reads it", () => {
    const { double, renderer, screen } = setUp();

    drawView(renderer, viewOf(screen, { camera: { x: 10.1, y: 5.3, zoom: 4 } }));

    // The screen is moved onto the device pixel 40 left of the canvas and 21 above it, four device pixels a pixel:
    // the first device pixel that is drawn starts at the eleventh column, and a quarter into the sixth row.
    expect(callsOf(double, "uniform4f").find(([location]) => (location as { uniform: string }).uniform === "u_bounds")?.slice(1)).toEqual([0, 0, 344, 235]);
    expect(callsOf(double, "uniform2i").slice(1)).toEqual([[{ uniform: "u_first" }, 0, 0], [{ uniform: "u_anchor" }, -40, -21]]);
    expect(callsOf(double, "uniform2f")).toEqual([[{ uniform: "u_scale" }, 4, 4]]);
    expect(callsOf(double, "uniform4fv")).toEqual([[{ uniform: "u_across" }, renderer.places, 0, 4], [{ uniform: "u_down" }, renderer.places, 4, 4]]);
    expect([...renderer.places]).toEqual([10, 0, 0.25, 0, 5, 0.25, 0.25, 0]);
  });

  it("should tell it the same way where the screen is reduced, and where it is magnified by a number that is not whole", () => {
    const { renderer, screen } = setUp();

    drawView(renderer, viewOf(screen, { camera: { x: -11.3, y: -7.7, zoom: 0.5 } }));

    // The screen is moved onto the device pixel 6 across and 4 down, two pixels of it a device pixel.
    expect([...renderer.places]).toEqual([0, 0, 2, 0, 0, 0, 2, 0]);

    drawView(renderer, viewOf(screen, { camera: { x: 1, y: 0.5, zoom: 2.5 } }));

    // The screen stays 2.5 device pixels left of the canvas and 1.25 above it, two fifths of a pixel a device pixel.
    const [column, across, coarse = 0, fine = 0, row, down] = renderer.places;

    expect([column, row]).toEqual([1, 0]);
    expect(across).toBeCloseTo(0, 6);
    expect(down).toBeCloseTo(0.5, 6);
    expect(coarse + fine).toBeCloseTo(0.4, 6);
  });

  it("should draw a screen for each layer, from the bottom one to the top one", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;
    const [, other] = createScreen(renderer, 640, 448);

    invariant(isDefined(other), "the other screen is created");

    double.calls.length = 0;
    drawView(renderer, viewOf(screen, { layers: [{ screen, rect: { x: 0, y: 0, width: 96, height: 64 } }, { screen: other, rect: { x: 100, y: 0, width: 320, height: 224 } }, { screen, rect: { x: 0, y: 100, width: 96, height: 64 } }] }));

    expect(callsOf(double, "bindTexture")).toEqual([[gl.TEXTURE_2D, screen.target?.texture], [gl.TEXTURE_2D, other.target?.texture], [gl.TEXTURE_2D, screen.target?.texture]]);
    expect(callsOf(double, "drawArrays")).toHaveLength(3);
    expect(callsOf(double, "uniform2f")).toEqual([[{ uniform: "u_scale" }, 1, 1], [{ uniform: "u_scale" }, 0.5, 0.5], [{ uniform: "u_scale" }, 1, 1]]);
  });

  it("should not draw a screen that lies off the canvas", () => {
    const { double, renderer, screen } = setUp();

    expect(drawView(renderer, viewOf(screen, { camera: { x: 5000, y: 5000, zoom: 1 } }))).toBeNull();
    expect(callsOf(double, "drawArrays")).toEqual([]);
    expect(callsOf(double, "clear")).toHaveLength(1);
  });

  it("should draw only the background for a view with no screen", () => {
    const { double, renderer, screen } = setUp();

    expect(drawView(renderer, viewOf(screen, { layers: [] }))).toBeNull();
    expect(callsOf(double, "drawArrays")).toEqual([]);
    expect(callsOf(double, "clear")).toHaveLength(1);
  });

  it("should draw no checkerboard unless it is given one", () => {
    const { double, renderer, screen } = setUp();

    drawView(renderer, viewOf(screen));

    expect(callsOf(double, "uniform1i")).toEqual([[{ uniform: "u_square" }, 0]]);
  });

  it("should draw the squares of a checkerboard a whole number of device pixels wide, and at least one", () => {
    const { double, renderer, screen } = setUp();
    const checkerboard = { light: 0xFFFFFFFF, dark: 0xCCCCCC80, size: 8 };

    drawView(renderer, viewOf(screen, { checkerboard }));
    drawView(renderer, viewOf(screen, { checkerboard: { ...checkerboard, size: 0.2 } }));

    // A canvas of 480 device pixels over a viewport of 320 screen pixels is a display of one and a half device pixels a screen pixel.
    drawView(renderer, viewOf(screen, { checkerboard: { ...checkerboard, size: 5 }, viewport: { width: 320, height: 180 } }));

    expect(callsOf(double, "uniform1i").map(([, square]) => square)).toEqual([8, 1, 8]);
    expect(callsOf(double, "uniform4f").find(([location]) => (location as { uniform: string }).uniform === "u_light")?.slice(1)).toEqual([1, 1, 1, 1]);
    expect(callsOf(double, "uniform4f").find(([location]) => (location as { uniform: string }).uniform === "u_dark")?.slice(1)).toEqual([102 / 255, 102 / 255, 102 / 255, 128 / 255]);
  });

  it("should draw the pixel grid on a screen whose pixels are large enough, and on no other", () => {
    const { double, renderer, screen } = setUp();
    const grid = { color: 0xFFFFFF40, from: 8 };
    const gridOf = (): ReadonlyArray<unknown> | undefined => callsOf(double, "uniform4f").findLast(([location]) => (location as { uniform: string }).uniform === "u_grid")?.slice(1);

    drawView(renderer, viewOf(screen, { grid, camera: { x: 0, y: 0, zoom: 8 } }));

    expect(gridOf()).toEqual([64 / 255, 64 / 255, 64 / 255, 64 / 255]);

    drawView(renderer, viewOf(screen, { grid, camera: { x: 0, y: 0, zoom: 7.9 } }));

    expect(gridOf()).toEqual([0, 0, 0, 0]);

    drawView(renderer, viewOf(screen, { camera: { x: 0, y: 0, zoom: 32 } }));

    expect(gridOf()).toEqual([0, 0, 0, 0]);
  });

  it("should draw the grid only when the pixels are large enough across and down", () => {
    const { double, renderer, screen } = setUp();
    const layers = [{ screen, rect: { x: 0, y: 0, width: 96, height: 16 } }];

    // Eight device pixels a pixel across, and two down.
    drawView(renderer, viewOf(screen, { grid: { color: 0xFFFFFF40, from: 8 }, camera: { x: 0, y: 0, zoom: 8 }, layers }));

    expect(callsOf(double, "uniform4f").findLast(([location]) => (location as { uniform: string }).uniform === "u_grid")?.slice(1)).toEqual([0, 0, 0, 0]);
  });

  it("should never draw the grid over a screen that is reduced, whatever size it is asked from", () => {
    const { double, renderer, screen } = setUp();

    drawView(renderer, viewOf(screen, { grid: { color: 0xFFFFFF40, from: 0 }, camera: { x: 0, y: 0, zoom: 0.5 } }));

    expect(callsOf(double, "uniform4f").findLast(([location]) => (location as { uniform: string }).uniform === "u_grid")?.slice(1)).toEqual([0, 0, 0, 0]);
  });

  it("should draw nothing at all when a screen of the view is not one of the renderer's own", () => {
    const { double, renderer, screen } = setUp();
    const [, other] = createRenderer(createContextDouble().gl);

    invariant(isDefined(other), "the other renderer is created");

    const [, foreign] = createScreen(other, 96, 64);

    invariant(isDefined(foreign), "the other screen is created");

    const error = drawView(renderer, viewOf(screen, { layers: [{ screen, rect: { x: 0, y: 0, width: 96, height: 64 } }, { screen: foreign, rect: { x: 0, y: 0, width: 96, height: 64 } }] }));

    expect(error?.code).toBe(ERendererErrorCode.UNKNOWN_SCREEN);
    expect(error?.message).toBe("A screen of the view was not made by this renderer, or was disposed of");
    expect(callsOf(double, "clear")).toEqual([]);
  });

  it("should refuse a screen that was disposed of, a lost context and a renderer that was disposed of", () => {
    const { double, renderer, screen } = setUp();
    const view = viewOf(screen);

    disposeScreen(renderer, screen);

    expect(drawView(renderer, view)?.code).toBe(ERendererErrorCode.UNKNOWN_SCREEN);

    double.isLost = true;

    expect(drawView(renderer, view)?.code).toBe(ERendererErrorCode.CONTEXT_LOST);

    disposeRenderer(renderer);

    expect(drawView(renderer, view)?.code).toBe(ERendererErrorCode.DISPOSED);
    expect(callsOf(double, "drawArrays")).toEqual([]);
  });

  it("should not say the canvas is drawn when the context is lost while it is", () => {
    for (const last of ["clear", "drawArrays"]) {
      const { double, renderer, screen } = setUp();

      double.onCall = ({ name }) => {
        double.isLost ||= name === last;
      };

      expect(drawView(renderer, viewOf(screen))?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
      expect(renderer.resources).toBeNull();
      expect(screen.target).toBeNull();
    }
  });
});
