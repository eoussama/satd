import type { IRenderer } from "../../src/types/renderer.type.ts";
import type { IContextDouble } from "../doubles/context.double.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { describe, expect, it } from "vitest";

import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";
import { createPainting } from "../../src/helpers/painting.helper.ts";
import { createRenderer, disposeRenderer, restoreRenderer, takeResources } from "../../src/helpers/renderer.helper.ts";
import { createTarget } from "../../src/helpers/target.helper.ts";
import { callsOf, createContextDouble } from "../doubles/context.double.ts";



/**
 * @description
 * Make a renderer on a context that stands in for a real one, and give it a sheet, a sprite and two screens
 * as the functions that upload a texture and create a screen would
 *
 * @returns The context and the renderer
 */
function setUp(): { double: IContextDouble; renderer: IRenderer } {
  const double = createContextDouble();
  const [error, renderer] = createRenderer(double.gl);

  invariant(isDefined(renderer), `the renderer is created: ${error?.message}`);

  renderer.textures.sheets.set(EFontSheet.FONT1, { handle: double.gl.createTexture(), width: 2, height: 2, isAlphaMap: true, hasAlpha: true });
  renderer.textures.sprites.set("test:picture", { handle: double.gl.createTexture(), width: 1, height: 1, isAlphaMap: false, hasAlpha: true });

  for (const [width, height] of [[640, 448], [1920, 1080]] as const) {
    const [, target] = createTarget(double.gl, width, height);

    invariant(isDefined(target), "what the screen is painted into is made");

    renderer.screens.add({ width, height, target, painting: createPainting() });
  }

  return { double, renderer };
}

describe("createRenderer", () => {
  it("should refuse to be made without a context, and say that it draws with WebGL2", () => {
    for (const nothing of [null, undefined]) {
      const [error, renderer] = createRenderer(nothing);

      expect(renderer).toBeNull();
      expect(error?.code).toBe(ERendererErrorCode.UNSUPPORTED);
      expect(error?.message).toBe("The renderer draws with WebGL2, and it was handed no context of it");
    }
  });

  it("should refuse a context that is lost, before it makes anything on it", () => {
    const double = createContextDouble();

    double.isLost = true;

    const [error, renderer] = createRenderer(double.gl);

    expect(renderer).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
    expect(callsOf(double, "createShader")).toEqual([]);
  });

  it("should fail with what the compiler says when a program does not compile", () => {
    const double = createContextDouble();

    double.failures.add("fragment");

    const [error, renderer] = createRenderer(double.gl);

    expect(renderer).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.PROGRAM_FAILED);
    expect(error?.message).toContain("the shader is wrong");
  });

  it("should start with its programs made, no texture and no screen", () => {
    const double = createContextDouble();
    const [error, renderer] = createRenderer(double.gl);

    expect(error).toBeNull();
    expect(renderer?.gl).toBe(double.gl);
    expect(renderer?.resources).not.toBeNull();
    expect(renderer?.isDisposed).toBe(false);
    expect(renderer?.screens.size).toBe(0);
    expect([renderer?.textures.sheets.size, renderer?.textures.sprites.size, renderer?.textures.previews.size, renderer?.textures.buttons.size]).toEqual([0, 0, 0, 0]);
    expect(renderer?.spare.capacity).toBe(1024);
    expect(renderer?.places).toEqual(new Float32Array(8));
  });

  it("should ask the context how large a texture and a screen can be", () => {
    const double = createContextDouble();

    double.textureSize = 4096;
    double.viewport = [4096, 2048];

    expect(createRenderer(double.gl)[1]?.limits).toEqual({ textureSize: 4096, screenWidth: 4096, screenHeight: 2048 });
  });

  it("should take a context that is lost while it is asked to allow no screen at all", () => {
    const double = createContextDouble();

    // The programs are made, and the context is lost before it is asked for its limits.
    double.onCall = ({ name }) => {
      double.isLost ||= name === "getParameter";
    };

    expect(createRenderer(double.gl)[1]?.limits).toEqual({ textureSize: 0, screenWidth: 0, screenHeight: 0 });
  });
});

describe("takeResources", () => {
  it("should give what the renderer keeps on the graphics card", () => {
    const { renderer } = setUp();

    expect(takeResources(renderer)).toEqual([null, renderer.resources]);
  });

  it("should refuse a renderer that was disposed of", () => {
    const { renderer } = setUp();

    disposeRenderer(renderer);

    const [error, resources] = takeResources(renderer);

    expect(resources).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.DISPOSED);
  });

  it("should forget every texture and what every screen is painted into when it finds the context lost", () => {
    const { double, renderer } = setUp();

    double.isLost = true;

    const [error, resources] = takeResources(renderer);

    expect(resources).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
    expect(renderer.resources).toBeNull();
    expect(renderer.textures.sheets.size + renderer.textures.sprites.size).toBe(0);
    expect([...renderer.screens].map(screen => screen.target)).toEqual([null, null]);
    expect(renderer.screens.size).toBe(2);
  });

  it("should delete nothing from a lost context, which has let go of everything already", () => {
    const { double, renderer } = setUp();

    double.isLost = true;
    double.calls.length = 0;
    takeResources(renderer);

    expect(double.calls.map(call => call.name)).toEqual(["isContextLost"]);
  });

  it("should keep refusing once the browser has brought the context back, until the renderer is restored", () => {
    const { double, renderer } = setUp();

    double.isLost = true;
    takeResources(renderer);
    double.isLost = false;

    const [error] = takeResources(renderer);

    expect(error?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
    expect(error?.message).toBe("The context was lost, and the renderer was not restored since");
  });
});

describe("restoreRenderer", () => {
  it("should make its programs and its buffers again, and every screen at the size it had", () => {
    const { double, renderer } = setUp();
    const screens = [...renderer.screens];

    double.isLost = true;
    takeResources(renderer);
    double.isLost = false;
    double.live.clear();
    double.calls.length = 0;

    expect(restoreRenderer(renderer)).toBeNull();
    expect(takeResources(renderer)[0]).toBeNull();
    expect([...renderer.screens]).toEqual(screens);
    expect(screens.every(screen => isDefined(screen.target))).toBe(true);
    expect(callsOf(double, "texImage2D").slice(1).map(call => call.slice(3, 5))).toEqual([[640, 448], [1920, 1080]]);
    expect(double.live.size).toBe(7 + 2 * 2);
  });

  it("should hold no texture afterwards: every one is for the caller to upload again", () => {
    const { double, renderer } = setUp();

    double.isLost = true;
    takeResources(renderer);
    double.isLost = false;
    restoreRenderer(renderer);

    expect(renderer.textures.sheets.size + renderer.textures.sprites.size).toBe(0);
  });

  it("should restore a renderer that never found its context lost, when the context came and went between two calls", () => {
    const { double, renderer } = setUp();
    const before = renderer.resources;

    double.live.clear();
    double.calls.length = 0;

    expect(restoreRenderer(renderer)).toBeNull();
    expect(renderer.resources).not.toBe(before);
    expect(renderer.textures.sheets.size).toBe(0);
    expect(double.calls.some(call => call.name.startsWith("delete") && call.name !== "deleteShader")).toBe(false);
  });

  it("should refuse while the context is still lost", () => {
    const { double, renderer } = setUp();

    double.isLost = true;

    expect(restoreRenderer(renderer)?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
    expect(restoreRenderer(renderer)?.message).toBe("The context is still lost");
    expect(renderer.resources).toBeNull();
  });

  it("should refuse a renderer that was disposed of", () => {
    const { renderer } = setUp();

    disposeRenderer(renderer);

    expect(restoreRenderer(renderer)?.code).toBe(ERendererErrorCode.DISPOSED);
  });

  it("should fail with what the compiler says when a program no longer compiles, and stay unrestored", () => {
    const { double, renderer } = setUp();

    double.failures.add("vertex");

    expect(restoreRenderer(renderer)?.code).toBe(ERendererErrorCode.PROGRAM_FAILED);
    expect(takeResources(renderer)[0]?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
  });

  it("should leave nothing on the graphics card when a screen cannot be made again, and stay unrestored", () => {
    const { double, renderer } = setUp();

    double.live.clear();

    // The first screen is made again, and the second cannot be drawn to.
    double.onCall = ({ name }) => {
      if (name === "checkFramebufferStatus" && callsOf(double, "checkFramebufferStatus").length === 4) {
        double.failures.add("framebuffer");
      }
    };

    expect(restoreRenderer(renderer)?.code).toBe(ERendererErrorCode.RESOURCE_FAILED);
    expect(double.live.size).toBe(0);
    expect(renderer.resources).toBeNull();
    expect([...renderer.screens].map(screen => screen.target)).toEqual([null, null]);
  });
});

describe("disposeRenderer", () => {
  it("should take everything off the graphics card: its programs, its buffers, its textures and its screens", () => {
    const { double, renderer } = setUp();

    expect(double.live.size).toBe(7 + 2 + 2 * 2);

    disposeRenderer(renderer);

    expect(double.live.size).toBe(0);
  });

  it("should leave the renderer with nothing, and no screen of its own", () => {
    const { renderer } = setUp();
    const screens = [...renderer.screens];

    disposeRenderer(renderer);

    expect(renderer.isDisposed).toBe(true);
    expect(renderer.resources).toBeNull();
    expect(renderer.screens.size).toBe(0);
    expect(renderer.textures.sheets.size + renderer.textures.sprites.size).toBe(0);
    expect(screens.map(screen => screen.target)).toEqual([null, null]);
  });

  it("should do nothing when it is disposed of again", () => {
    const { double, renderer } = setUp();

    disposeRenderer(renderer);
    double.calls.length = 0;
    disposeRenderer(renderer);

    expect(double.calls).toEqual([]);
    expect(renderer.isDisposed).toBe(true);
  });

  it("should ask a lost context to delete nothing", () => {
    const { double, renderer } = setUp();

    double.isLost = true;
    double.calls.length = 0;
    disposeRenderer(renderer);

    expect(double.calls.map(call => call.name)).toEqual(["isContextLost"]);
    expect(renderer.isDisposed).toBe(true);
  });

  it("should skip a screen that was left with nothing to paint into", () => {
    const { double, renderer } = setUp();
    const [first] = renderer.screens;

    invariant(isDefined(first), "the renderer has a screen");

    first.target = null;
    disposeRenderer(renderer);

    expect(callsOf(double, "deleteFramebuffer")).toHaveLength(1);
  });
});
