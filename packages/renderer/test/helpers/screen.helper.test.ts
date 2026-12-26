import type { IRenderer } from "../../src/types/renderer.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";
import type { IContextDouble } from "../doubles/context.double.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { ESkipReason, ETextureAddress } from "@satd/raster";
import { describe, expect, it } from "vitest";

import { QUAD_BYTES, SPAN_OFFSET, TEXTURE_UNITS } from "../../src/consts/index.ts";
import { EPaintAttribute } from "../../src/enums/paint-attribute.enum.ts";
import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";
import { createRenderer, disposeRenderer, restoreRenderer } from "../../src/helpers/renderer.helper.ts";
import { createScreen, disposeScreen, paintScreen, readScreen, resizeScreen } from "../../src/helpers/screen.helper.ts";
import { uploadSheet, uploadSprite } from "../../src/helpers/texture.helper.ts";
import { boxOf, glyphOf, listOf, rectangleOf, spriteOf, WHITE } from "../builders/command.builder.ts";
import { pictureOf, sheetOf } from "../builders/texture.builder.ts";
import { callsOf, createContextDouble } from "../doubles/context.double.ts";



/**
 * @description
 * A rectangle that covers 4 by 4 pixels from the top left corner of the screen
 */
const SQUARE = rectangleOf(0, 0, 4, 4);

/**
 * @description
 * Make a renderer on a context that stands in for a real one, with a sheet, twelve sprites and a screen of 640 by 448,
 * and forget the calls that made them
 *
 * @returns The context, the renderer and the screen
 */
function setUp(): { double: IContextDouble; renderer: IRenderer; screen: IScreen } {
  const double = createContextDouble();
  const [, renderer] = createRenderer(double.gl);

  invariant(isDefined(renderer), "the renderer is created");

  uploadSheet(renderer, EFontSheet.FONT1, sheetOf(2, 2, [0, 85, 170, 255]));

  for (let index = 0; index < 12; index++) {
    uploadSprite(renderer, `test:picture${index}`, pictureOf(1, 1, [index, 0, 0, 255]));
  }

  const [, screen] = createScreen(renderer, 640, 448);

  invariant(isDefined(screen), "the screen is created");

  double.calls.length = 0;

  return { double, renderer, screen };
}

describe("createScreen", () => {
  it("should make a screen of exactly the size it is asked for, which the renderer keeps", () => {
    const { double, renderer } = setUp();
    const [error, screen] = createScreen(renderer, 1920, 1080);

    expect(error).toBeNull();
    expect(screen).toMatchObject({ width: 1920, height: 1080 });
    expect(screen?.target).not.toBeNull();
    expect(isDefined(screen) && renderer.screens.has(screen)).toBe(true);
    expect(callsOf(double, "texImage2D").at(0)?.slice(3, 5)).toEqual([1920, 1080]);
  });

  it("should make as many screens as it is asked for, each with a framebuffer of its own", () => {
    const { renderer, screen } = setUp();
    const [, second] = createScreen(renderer, 640, 448);

    expect(renderer.screens.size).toBe(2);
    expect(second?.target?.framebuffer).not.toBe(screen.target?.framebuffer);
  });

  it("should refuse a size that is not one a screen can have", () => {
    const { double, renderer } = setUp();
    const [error, screen] = createScreen(renderer, 640.5, 448);

    expect(screen).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.INVALID_SIZE);
    expect(double.calls.map(call => call.name)).toEqual(["isContextLost"]);
  });

  it("should refuse a screen that is larger than the context draws to, and not draw it smaller", () => {
    const { double, renderer } = setUp();
    const [error, screen] = createScreen(renderer, 15_360, 8640);

    expect(screen).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.SCREEN_TOO_LARGE);
    expect(error?.message).toBe("A screen of 15360 by 8640 is larger than this context draws to, which is 8192 by 8192");
    expect(renderer.screens.size).toBe(1);
    expect(callsOf(double, "createTexture")).toEqual([]);
  });

  it("should fail when the context cannot draw to it, and keep no screen", () => {
    const { double, renderer } = setUp();

    double.failures.add("framebuffer");

    const [error, screen] = createScreen(renderer, 320, 200);

    expect(screen).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.RESOURCE_FAILED);
    expect(renderer.screens.size).toBe(1);
  });

  it("should refuse while the context is lost, and after the renderer is disposed of", () => {
    const { double, renderer } = setUp();

    double.isLost = true;

    expect(createScreen(renderer, 640, 448)[0]?.code).toBe(ERendererErrorCode.CONTEXT_LOST);

    disposeRenderer(renderer);

    expect(createScreen(renderer, 640, 448)[0]?.code).toBe(ERendererErrorCode.DISPOSED);
  });
});

describe("resizeScreen", () => {
  it("should make what the screen is painted into anew at the new size, and let the old one go", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;
    const { target } = screen;

    expect(resizeScreen(renderer, screen, 1920, 1080)).toBeNull();
    expect(screen).toMatchObject({ width: 1920, height: 1080 });
    expect(screen.target).not.toBe(target);
    expect(callsOf(double, "texImage2D")).toEqual([[gl.TEXTURE_2D, 0, gl.RGBA8, 1920, 1080, 0, gl.RGBA, gl.UNSIGNED_BYTE, null]]);
    expect(callsOf(double, "deleteFramebuffer")).toEqual([[target?.framebuffer]]);
    expect(callsOf(double, "deleteTexture")).toEqual([[target?.texture]]);
    expect(renderer.screens.has(screen)).toBe(true);
  });

  it("should keep the screen as it was when the context cannot draw to the new size", () => {
    const { double, renderer, screen } = setUp();
    const { target } = screen;

    double.failures.add("framebuffer");

    expect(resizeScreen(renderer, screen, 1920, 1080)?.code).toBe(ERendererErrorCode.RESOURCE_FAILED);
    expect(screen).toMatchObject({ width: 640, height: 448 });
    expect(screen.target).toBe(target);
    expect(double.live.has(target?.framebuffer ?? {})).toBe(true);
  });

  it("should leave a screen that has the size already as it is, pixels included", () => {
    const { double, renderer, screen } = setUp();

    expect(resizeScreen(renderer, screen, 640, 448)).toBeNull();
    expect(callsOf(double, "texImage2D")).toEqual([]);
  });

  it("should give it more room along one axis alone", () => {
    const { double, renderer, screen } = setUp();

    resizeScreen(renderer, screen, 640, 480);
    resizeScreen(renderer, screen, 800, 480);

    expect(callsOf(double, "texImage2D").map(call => call.slice(3, 5))).toEqual([[640, 480], [800, 480]]);
  });

  it("should refuse a size the context cannot draw to or a screen cannot have, and keep the screen as it was", () => {
    const { double, renderer, screen } = setUp();

    expect(resizeScreen(renderer, screen, 9000, 448)?.code).toBe(ERendererErrorCode.SCREEN_TOO_LARGE);
    expect(resizeScreen(renderer, screen, 0, 448)?.code).toBe(ERendererErrorCode.INVALID_SIZE);
    expect(screen).toMatchObject({ width: 640, height: 448 });
    expect(callsOf(double, "texImage2D")).toEqual([]);
  });

  it("should refuse a screen that is not one of the renderer's own", () => {
    const { renderer } = setUp();
    const [, other] = createRenderer(createContextDouble().gl);

    invariant(isDefined(other), "the other renderer is created");

    const [, foreign] = createScreen(other, 640, 448);

    invariant(isDefined(foreign), "the other screen is created");

    expect(resizeScreen(renderer, foreign, 800, 600)?.code).toBe(ERendererErrorCode.UNKNOWN_SCREEN);
    expect(foreign).toMatchObject({ width: 640, height: 448 });
  });

  it("should refuse while the context is lost", () => {
    const { double, renderer, screen } = setUp();

    double.isLost = true;

    expect(resizeScreen(renderer, screen, 800, 600)?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
  });
});

describe("disposeScreen", () => {
  it("should take what the screen is painted into off the graphics card, and the screen off the renderer", () => {
    const { double, renderer, screen } = setUp();
    const { target } = screen;

    disposeScreen(renderer, screen);

    expect(callsOf(double, "deleteFramebuffer")).toEqual([[target?.framebuffer]]);
    expect(callsOf(double, "deleteTexture")).toEqual([[target?.texture]]);
    expect(renderer.screens.size).toBe(0);
    expect(screen.target).toBeNull();
  });

  it("should leave a screen that cannot be painted or read any more", () => {
    const { renderer, screen } = setUp();

    disposeScreen(renderer, screen);

    expect(paintScreen(renderer, screen, listOf([]))[0]?.code).toBe(ERendererErrorCode.UNKNOWN_SCREEN);
    expect(readScreen(renderer, screen)[0]?.code).toBe(ERendererErrorCode.UNKNOWN_SCREEN);
    expect(readScreen(renderer, screen)[0]?.message).toBe("The screen was not made by this renderer, or was disposed of");
  });

  it("should do nothing when it is disposed of again", () => {
    const { double, renderer, screen } = setUp();

    disposeScreen(renderer, screen);
    double.calls.length = 0;
    disposeScreen(renderer, screen);

    expect(double.calls.map(call => call.name)).toEqual(["isContextLost"]);
  });

  it("should leave a screen of another renderer alone", () => {
    const { renderer } = setUp();
    const [, other] = createRenderer(createContextDouble().gl);

    invariant(isDefined(other), "the other renderer is created");

    const [, foreign] = createScreen(other, 640, 448);

    invariant(isDefined(foreign), "the other screen is created");

    disposeScreen(renderer, foreign);

    expect(foreign.target).not.toBeNull();
    expect(other.screens.has(foreign)).toBe(true);
  });

  it("should forget a screen of a lost context without asking the context to delete anything", () => {
    const { double, renderer, screen } = setUp();

    double.isLost = true;
    disposeScreen(renderer, screen);

    expect(callsOf(double, "deleteFramebuffer")).toEqual([]);
    expect(renderer.screens.size).toBe(0);
    expect(screen.target).toBeNull();
  });
});

describe("paintScreen", () => {
  it("should draw to the framebuffer of the screen through a viewport of its size, and leave the canvas as what is drawn to", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;

    paintScreen(renderer, screen, listOf([boxOf(SQUARE, WHITE)]));

    expect(callsOf(double, "bindFramebuffer")).toEqual([[gl.FRAMEBUFFER, screen.target?.framebuffer], [gl.FRAMEBUFFER, null]]);
    expect(callsOf(double, "viewport")).toEqual([[0, 0, 640, 448]]);
    expect(callsOf(double, "uniform2f")).toEqual([[{ uniform: "u_size" }, 640, 448]]);
  });

  it("should set everything it depends on each time, whatever was set before", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;

    paintScreen(renderer, screen, listOf([]));

    expect(callsOf(double, "disable").map(([what]) => what)).toEqual([gl.SCISSOR_TEST, gl.DEPTH_TEST, gl.STENCIL_TEST, gl.CULL_FACE, gl.DITHER, gl.RASTERIZER_DISCARD, gl.SAMPLE_COVERAGE, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.SCISSOR_TEST, gl.STENCIL_TEST]);
    expect(callsOf(double, "colorMask")).toEqual([[true, true, true, true]]);
    expect(callsOf(double, "enable")).toEqual([[gl.BLEND]]);
    expect(callsOf(double, "blendEquation")).toEqual([[gl.FUNC_ADD]]);
    expect(callsOf(double, "blendFuncSeparate")).toEqual([[gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA]]);
  });

  it("should start the screen from nothing when it is given no color", () => {
    const { double, renderer, screen } = setUp();

    paintScreen(renderer, screen, listOf([]));

    expect(callsOf(double, "clearColor")).toEqual([[0, 0, 0, 0]]);
    expect(callsOf(double, "clear")).toEqual([[double.gl.COLOR_BUFFER_BIT]]);
  });

  it("should start the screen from a color multiplied by its alpha, each channel rounded as a surface rounds it", () => {
    const { double, renderer, screen } = setUp();

    paintScreen(renderer, screen, listOf([]), 0x3A506BFF);
    paintScreen(renderer, screen, listOf([]), 0xFF800180);

    // At an alpha of 128, 255 becomes 128, 128 becomes 64.25 and 1 becomes 0.5, which goes up.
    expect(callsOf(double, "clearColor")).toEqual([[0x3A / 255, 0x50 / 255, 0x6B / 255, 1], [128 / 255, 64 / 255, 1 / 255, 128 / 255]]);
  });

  it("should hand the graphics card the quads of the list, and no more bytes than they take", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;
    const [, encoding] = paintScreen(renderer, screen, listOf([boxOf(SQUARE, WHITE), glyphOf(SQUARE), boxOf(rectangleOf(900, 0, 950, 4), WHITE)]));

    expect(encoding).toEqual({ quads: 2, batches: 1, skipped: [], unpainted: new Set() });
    expect(callsOf(double, "bufferSubData")).toEqual([[gl.ARRAY_BUFFER, 0, screen.painting.blocks[0]?.frame.bytes, 0, 2 * QUAD_BYTES]]);
  });

  it("should give the graphics card room for the quads once, and again only when a list outgrows it", () => {
    const { double, renderer, screen } = setUp();
    const boxes = Array.from({ length: 2000 }, () => boxOf(SQUARE, WHITE));

    paintScreen(renderer, screen, listOf(boxes.slice(0, 1500)));
    paintScreen(renderer, screen, listOf(boxes));
    paintScreen(renderer, screen, listOf(boxes.slice(0, 1200)));
    paintScreen(renderer, screen, listOf(boxes));

    // A block that outgrows its buffers is written into the spare ones, which grow to twice what they hold.
    expect(callsOf(double, "bufferData").map(([, bytes]) => bytes)).toEqual([1500 * QUAD_BYTES, 2048 * QUAD_BYTES]);
    expect(callsOf(double, "bufferSubData").map(call => call.slice(-2))).toEqual([[0, 1500 * QUAD_BYTES], [0, 2000 * QUAD_BYTES], [1200 * QUAD_BYTES, 800 * QUAD_BYTES]]);
  });

  it("should draw the quads of a list in one draw call when they read from few textures", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;
    const list = listOf([boxOf(SQUARE, WHITE), glyphOf(SQUARE), spriteOf(SQUARE, WHITE, "picture3"), glyphOf(SQUARE), boxOf(SQUARE, 0x00000080)]);
    const [, encoding] = paintScreen(renderer, screen, list);

    expect(encoding?.batches).toBe(1);
    expect(callsOf(double, "drawArraysInstanced")).toEqual([[gl.TRIANGLE_STRIP, 0, 4, 5]]);
  });

  it("should bind each texture of a draw call to the unit its quads read it from, over a texture that holds nothing", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;

    paintScreen(renderer, screen, listOf([glyphOf(SQUARE), spriteOf(SQUARE, WHITE, "picture3")]));

    const binds = callsOf(double, "bindTexture");
    const units = callsOf(double, "activeTexture").map(([unit]) => Number(unit) - gl.TEXTURE0);

    expect(binds.slice(0, TEXTURE_UNITS)).toEqual(Array.from({ length: TEXTURE_UNITS }, () => [gl.TEXTURE_2D, renderer.resources?.blank]));
    expect(binds.slice(TEXTURE_UNITS)).toEqual([[gl.TEXTURE_2D, renderer.textures.sheets.get(EFontSheet.FONT1)?.handle], [gl.TEXTURE_2D, renderer.textures.sprites.get("test:picture3")?.handle]]);
    expect(units).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0, 1]);
  });

  it("should take a draw call for every eight textures a list reads from one after the other, and read each from where its quads start", () => {
    const { double, renderer, screen } = setUp();
    const { gl } = double;
    const [, encoding] = paintScreen(renderer, screen, listOf(Array.from({ length: 20 }, (_, index) => spriteOf(SQUARE, WHITE, `picture${index % 12}`))));

    expect(encoding?.batches).toBe(3);
    expect(callsOf(double, "drawArraysInstanced")).toEqual([[gl.TRIANGLE_STRIP, 0, 4, 8], [gl.TRIANGLE_STRIP, 0, 4, 8], [gl.TRIANGLE_STRIP, 0, 4, 4]]);
    expect(callsOf(double, "vertexAttribPointer").filter(([attribute]) => attribute === EPaintAttribute.SPAN).map(call => call.at(-1))).toEqual([0, 8 * QUAD_BYTES, 16 * QUAD_BYTES]);
  });

  it("should draw nothing for an empty list, and still start the screen over", () => {
    const { double, renderer, screen } = setUp();

    expect(paintScreen(renderer, screen, listOf([]))).toEqual([null, { quads: 0, batches: 0, skipped: [], unpainted: new Set() }]);
    expect(callsOf(double, "drawArraysInstanced")).toEqual([]);
    expect(callsOf(double, "bufferSubData")).toEqual([]);
    expect(callsOf(double, "clear")).toHaveLength(1);
  });

  it("should not draw the draw calls an earlier, longer list left in its buffers", () => {
    const { double, renderer, screen } = setUp();

    paintScreen(renderer, screen, listOf(Array.from({ length: 20 }, (_, index) => spriteOf(SQUARE, WHITE, `picture${index % 12}`))));
    double.calls.length = 0;
    paintScreen(renderer, screen, listOf([glyphOf(SQUARE)]));

    expect(callsOf(double, "drawArraysInstanced")).toHaveLength(1);
  });

  it("should report what it skips for want of a texture, and paint the rest", () => {
    const { renderer, screen } = setUp();
    const [, encoding] = paintScreen(renderer, screen, listOf([spriteOf(SQUARE, WHITE, "nothing"), boxOf(SQUARE, WHITE)]));

    expect(encoding).toEqual({ quads: 1, batches: 1, skipped: [{ index: 0, reason: ESkipReason.MISSING_TEXTURE }], unpainted: new Set(["sprite"]) });
  });

  it("should paint by what the game's own drawing leaves set when it is told", () => {
    const { renderer, screen } = setUp();

    paintScreen(renderer, screen, listOf([boxOf(SQUARE, WHITE), spriteOf(SQUARE, WHITE, "picture0")]), 0x00000000, { blending: false, address: ETextureAddress.WRAP });

    // How the second quad reads its texture, in the third of the four bytes that say how it is painted.
    expect(screen.painting.blocks[0]?.frame.bytes.at(QUAD_BYTES + 70)).toBe(2);
  });

  describe("again", () => {
    const beside = boxOf(rectangleOf(100, 50, 140, 60), 0x112233FF);
    const under = boxOf(rectangleOf(0, 0, 30, 30), WHITE);

    it("should touch no pixel for a list that paints the same", () => {
      const { double, renderer, screen } = setUp();

      paintScreen(renderer, screen, listOf([under, beside]));
      double.calls.length = 0;

      expect(paintScreen(renderer, screen, listOf([under, beside]))).toEqual([null, { quads: 2, batches: 1, skipped: [], unpainted: new Set() }]);
      expect(double.calls.map(call => call.name).filter(name => name !== "isContextLost")).toEqual([]);
    });

    it("should paint the pixels a change covers and no others, with every quad that reaches into them", () => {
      const { double, renderer, screen } = setUp();
      const { gl } = double;

      paintScreen(renderer, screen, listOf([under, beside, boxOf(rectangleOf(4, 4, 8, 8), WHITE)]));
      double.calls.length = 0;
      paintScreen(renderer, screen, listOf([under, beside, boxOf(rectangleOf(6, 4, 10, 8), WHITE)]), 0x00000000);

      expect(callsOf(double, "scissor")).toEqual([[4, 4, 6, 4]]);
      expect(callsOf(double, "clear")).toEqual([[gl.COLOR_BUFFER_BIT]]);
      expect(callsOf(double, "enable").map(([what]) => what)).toEqual([gl.BLEND, gl.SCISSOR_TEST]);
      expect(callsOf(double, "drawArraysInstanced")).toEqual([[gl.TRIANGLE_STRIP, 0, 4, 3]]);
      expect(callsOf(double, "bufferSubData").map(call => call.slice(-2))).toEqual([[2 * QUAD_BYTES, QUAD_BYTES]]);
    });

    it("should mark the pixels of changes far apart, and paint them all at once", () => {
      const { double, renderer, screen } = setUp();
      const { gl } = double;

      paintScreen(renderer, screen, listOf([under, beside]));
      double.calls.length = 0;
      paintScreen(renderer, screen, listOf([{ ...under, color: 0x445566FF }, { ...beside, color: 0x445566FF }]));

      // The marks are taken off the whole screen first, and set where something changed.
      expect(callsOf(double, "clearStencil")).toEqual([[0], [1]]);
      expect(callsOf(double, "clear")).toEqual([[gl.STENCIL_BUFFER_BIT], [gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT], [gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT]]);
      expect(callsOf(double, "scissor")).toEqual([[0, 0, 30, 30], [100, 50, 40, 10]]);
      expect(callsOf(double, "stencilFunc")).toEqual([[gl.EQUAL, 1, 0xFF]]);
      expect(callsOf(double, "stencilOp")).toEqual([[gl.KEEP, gl.KEEP, gl.KEEP]]);
      expect(callsOf(double, "drawArraysInstanced")).toEqual([[gl.TRIANGLE_STRIP, 0, 4, 2]]);
      expect(callsOf(double, "disable").slice(-2)).toEqual([[gl.SCISSOR_TEST], [gl.STENCIL_TEST]]);
    });

    it("should paint the whole screen when it starts from another color, or was given another size in between", () => {
      const { double, renderer, screen } = setUp();
      const list = listOf([under, beside]);

      paintScreen(renderer, screen, list);

      for (const prepare of [() => {}, () => resizeScreen(renderer, screen, 800, 600)]) {
        prepare();
        double.calls.length = 0;
        paintScreen(renderer, screen, list, 0xFF0000FF);

        expect(callsOf(double, "scissor")).toEqual([]);
        expect(callsOf(double, "drawArraysInstanced")).toEqual([[double.gl.TRIANGLE_STRIP, 0, 4, 2]]);
      }
    });

    it("should work out again which pixels a list covers once the screen has another size, though the list is the same", () => {
      const { renderer, screen } = setUp();
      const list = listOf([boxOf(rectangleOf(0, 0, 1000, 10), WHITE)]);
      const readRight = (): number | undefined => screen.painting.blocks[0]?.frame.floats[SPAN_OFFSET + 2];

      paintScreen(renderer, screen, list);

      expect(readRight()).toBe(640);

      resizeScreen(renderer, screen, 800, 600);
      paintScreen(renderer, screen, list);

      expect(readRight()).toBe(800);
    });

    it("should hand every quad over again once a lost context is back, though the list is the same", () => {
      const { double, renderer, screen } = setUp();
      const { gl } = double;
      const list = listOf([under, beside]);

      paintScreen(renderer, screen, list);
      restoreRenderer(renderer);
      double.calls.length = 0;
      paintScreen(renderer, screen, list);

      expect(callsOf(double, "bufferSubData").map(call => call.slice(-2))).toEqual([[0, 2 * QUAD_BYTES]]);
      expect(callsOf(double, "drawArraysInstanced")).toEqual([[gl.TRIANGLE_STRIP, 0, 4, 2]]);
    });

    it("should paint what reads a texture that was uploaded again, though the list is the same", () => {
      const { double, renderer, screen } = setUp();
      const list = listOf([under, spriteOf(rectangleOf(200, 200, 210, 210), WHITE, "picture1")]);

      paintScreen(renderer, screen, list);
      uploadSprite(renderer, "test:picture1", pictureOf(1, 1, [9, 9, 9, 255]));
      double.calls.length = 0;
      paintScreen(renderer, screen, list);

      expect(callsOf(double, "scissor")).toEqual([[200, 200, 10, 10]]);
    });

    it("should go by what each screen was painted from itself", () => {
      const { double, renderer, screen } = setUp();
      const [, other] = createScreen(renderer, 640, 448);

      invariant(isDefined(other), "the other screen is created");
      paintScreen(renderer, screen, listOf([under]));
      paintScreen(renderer, other, listOf([beside]));
      double.calls.length = 0;
      paintScreen(renderer, screen, listOf([under]));
      paintScreen(renderer, other, listOf([beside]));

      expect(callsOf(double, "drawArraysInstanced")).toEqual([]);
    });

    it("should leave nothing on the graphics card of a screen that is disposed of, nor of its blocks", () => {
      const { double, renderer, screen } = setUp();
      const before = double.live.size;

      paintScreen(renderer, screen, listOf(Array.from<typeof under>({ length: 9000 }).fill(under)));

      expect(double.live.size).toBe(before + 2 * 4);

      paintScreen(renderer, screen, listOf([under]));

      expect(double.live.size).toBe(before + 2);

      disposeScreen(renderer, screen);

      expect(double.live.size).toBe(before - 3);
    });
  });

  it("should refuse a screen of another renderer, while the context is lost, and after the renderer is disposed of", () => {
    const { double, renderer, screen } = setUp();
    const [, other] = createRenderer(createContextDouble().gl);

    invariant(isDefined(other), "the other renderer is created");

    expect(paintScreen(other, screen, listOf([]))[0]?.code).toBe(ERendererErrorCode.UNKNOWN_SCREEN);

    double.isLost = true;

    expect(paintScreen(renderer, screen, listOf([]))[0]?.code).toBe(ERendererErrorCode.CONTEXT_LOST);

    disposeRenderer(renderer);

    expect(paintScreen(renderer, screen, listOf([]))[0]?.code).toBe(ERendererErrorCode.DISPOSED);
    expect(callsOf(double, "drawArraysInstanced")).toEqual([]);
  });

  it("should not say a list is painted when the context is lost while it is, and forget what the context held", () => {
    for (const last of ["clear", "bufferSubData", "drawArraysInstanced"]) {
      const { double, renderer, screen } = setUp();

      double.onCall = ({ name }) => {
        double.isLost ||= name === last;
      };

      const [error, encoding] = paintScreen(renderer, screen, listOf([boxOf(SQUARE, WHITE), glyphOf(SQUARE)]));

      expect(error?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
      expect(encoding).toBeNull();
      expect(renderer.resources).toBeNull();
      expect(renderer.textures.sheets.size).toBe(0);
      expect(screen.target).toBeNull();
    }
  });
});

describe("readScreen", () => {
  it("should read every pixel of the screen from its framebuffer, row by row from the top", () => {
    const { double, renderer } = setUp();
    const { gl } = double;
    const [, screen] = createScreen(renderer, 3, 2);

    invariant(isDefined(screen), "the screen is created");

    const [error, surface] = readScreen(renderer, screen);

    expect(error).toBeNull();
    expect(surface?.width).toBe(3);
    expect(surface?.height).toBe(2);
    expect([...surface?.pixels ?? []]).toEqual([0, 0, 0, 255, 1, 0, 0, 255, 2, 0, 0, 255, 0, 1, 0, 255, 1, 1, 0, 255, 2, 1, 0, 255]);
    expect(callsOf(double, "readPixels").at(0)?.slice(0, 6)).toEqual([0, 0, 3, 2, gl.RGBA, gl.UNSIGNED_BYTE]);
    expect(callsOf(double, "bindFramebuffer").slice(-2)).toEqual([[gl.FRAMEBUFFER, screen.target?.framebuffer], [gl.FRAMEBUFFER, null]]);
  });

  it("should read a part of the screen as a surface of the size of the part", () => {
    const { renderer, screen } = setUp();
    const [, surface] = readScreen(renderer, screen, rectangleOf(100, 200, 102, 201));

    expect(surface?.width).toBe(2);
    expect(surface?.height).toBe(1);
    expect([...surface?.pixels ?? []]).toEqual([100, 200, 0, 255, 101, 200, 0, 255]);
  });

  it("should read one pixel, to pick its color", () => {
    const { renderer, screen } = setUp();

    expect([...readScreen(renderer, screen, rectangleOf(639, 447, 640, 448))[1]?.pixels ?? []]).toEqual([639 % 256, 447 % 256, 0, 255]);
  });

  it("should refuse a part that does not lie on the screen, is turned around, is empty, or is not whole pixels", () => {
    const { double, renderer, screen } = setUp();
    const parts = [rectangleOf(-1, 0, 4, 4), rectangleOf(0, -1, 4, 4), rectangleOf(0, 0, 641, 4), rectangleOf(0, 0, 4, 449), rectangleOf(4, 0, 0, 4), rectangleOf(0, 4, 4, 4), rectangleOf(0.5, 0, 4, 4), rectangleOf(0, 0, 4, Number.NaN)];

    for (const part of parts) {
      expect(readScreen(renderer, screen, part)[0]?.code).toBe(ERendererErrorCode.INVALID_AREA);
    }

    expect(readScreen(renderer, screen, rectangleOf(4, 0, 0, 4))[0]?.message).toBe("The part from 4, 0 to 0, 4 is not a part of a screen of 640 by 448");
    expect(callsOf(double, "readPixels")).toEqual([]);
  });

  it("should refuse a screen of another renderer, and while the context is lost", () => {
    const { double, renderer, screen } = setUp();
    const [, other] = createRenderer(createContextDouble().gl);

    invariant(isDefined(other), "the other renderer is created");

    expect(readScreen(other, screen)[0]?.code).toBe(ERendererErrorCode.UNKNOWN_SCREEN);

    double.isLost = true;

    expect(readScreen(renderer, screen)[0]?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
  });

  it("should hand no pixels over when the context is lost while they are read, where they would pass for an empty screen", () => {
    const { double, renderer, screen } = setUp();

    double.onCall = ({ name }) => {
      double.isLost ||= name === "readPixels";
    };

    const [error, surface] = readScreen(renderer, screen, { left: 0, top: 0, right: 2, bottom: 2 });

    expect(error?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
    expect(surface).toBeNull();
    expect(screen.target).toBeNull();
  });
});
