import type { TResult } from "@eoussama/core";

import type { IScreenTarget } from "../types/index.ts";

import { ERendererErrorCode } from "../enums/index.ts";
import { RendererError } from "../errors/index.ts";
import { prepareTexture } from "./resources.helper.ts";



/**
 * @description
 * Give the texture that is bound room for a screen of a size, 4 bytes a pixel. It holds nothing after that.
 *
 * @param gl - The context
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 */
export function sizeTarget(gl: WebGL2RenderingContext, width: number, height: number): void {
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
}

/**
 * @description
 * Make what a screen is painted into: a texture of exactly its size, and the framebuffer that draws to it.
 * It holds nothing at first. Nothing is left on the graphics card when it fails.
 *
 * @param gl - The context
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @returns What was made, or an error if the context cannot draw to it or is lost
 */
export function createTarget(gl: WebGL2RenderingContext, width: number, height: number): TResult<RendererError, IScreenTarget> {
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  sizeTarget(gl, width, height);
  prepareTexture(gl);

  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  if (status === gl.FRAMEBUFFER_COMPLETE) {
    return [null, { framebuffer, texture }];
  }

  deleteTarget(gl, { framebuffer, texture });

  return gl.isContextLost()
    ? [new RendererError(ERendererErrorCode.CONTEXT_LOST, "The context was lost while a screen was made"), null]
    : [new RendererError(ERendererErrorCode.RESOURCE_FAILED, `The context cannot draw to a screen of ${width} by ${height}`), null];
}

/**
 * @description
 * Take what a screen is painted into off the graphics card
 *
 * @param gl - The context
 * @param target - What was made for the screen
 */
export function deleteTarget(gl: WebGL2RenderingContext, target: IScreenTarget): void {
  gl.deleteFramebuffer(target.framebuffer);
  gl.deleteTexture(target.texture);
}
