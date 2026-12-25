import { describe, expect, it } from "vitest";

import { ERendererErrorCode } from "../../src/enums/renderer-error-code.enum.ts";
import { createTarget, deleteTarget, sizeTarget } from "../../src/helpers/target.helper.ts";
import { callsOf, createContextDouble } from "../doubles/context.double.ts";



describe("sizeTarget", () => {
  it("should give the bound texture room for 4 bytes a pixel, and hand it none", () => {
    const double = createContextDouble();
    const { gl } = double;

    sizeTarget(gl, 1920, 1080);

    expect(callsOf(double, "texImage2D")).toEqual([[gl.TEXTURE_2D, 0, gl.RGBA8, 1920, 1080, 0, gl.RGBA, gl.UNSIGNED_BYTE, null]]);
  });
});

describe("createTarget", () => {
  it("should make a texture of exactly the size of the screen, and a framebuffer that draws to it", () => {
    const double = createContextDouble();
    const { gl } = double;
    const [error, target] = createTarget(gl, 640, 448);

    expect(error).toBeNull();
    expect(new Set([target?.framebuffer, target?.texture])).toEqual(double.live);
    expect(callsOf(double, "texImage2D").at(0)?.slice(3, 5)).toEqual([640, 448]);
    expect(callsOf(double, "framebufferTexture2D")).toEqual([[gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target?.texture, 0]]);
  });

  it("should leave the canvas as what is drawn to", () => {
    const double = createContextDouble();

    createTarget(double.gl, 640, 448);

    expect(callsOf(double, "bindFramebuffer").at(-1)).toEqual([double.gl.FRAMEBUFFER, null]);
  });

  it("should fail when the context cannot draw to it, and leave nothing behind", () => {
    const double = createContextDouble();

    double.failures.add("framebuffer");

    const [error, target] = createTarget(double.gl, 640, 448);

    expect(target).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.RESOURCE_FAILED);
    expect(error?.message).toBe("The context cannot draw to a screen of 640 by 448");
    expect(double.live.size).toBe(0);
  });

  it("should blame a lost context when the context is lost", () => {
    const double = createContextDouble();

    double.isLost = true;

    const [error, target] = createTarget(double.gl, 640, 448);

    expect(target).toBeNull();
    expect(error?.code).toBe(ERendererErrorCode.CONTEXT_LOST);
  });
});

describe("deleteTarget", () => {
  it("should take the framebuffer and its texture off the graphics card", () => {
    const double = createContextDouble();
    const [, target] = createTarget(double.gl, 640, 448);

    expect(double.live.size).toBe(2);

    deleteTarget(double.gl, target ?? { framebuffer: {}, texture: {} });

    expect(double.live.size).toBe(0);
  });
});
