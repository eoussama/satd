import type { TNullable, TResult } from "@eoussama/core";

import type { ILimits, IRenderer, IResources } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { ERendererErrorCode } from "../enums/index.ts";
import { RendererError } from "../errors/index.ts";
import { dropBlock } from "./block.helper.ts";
import { createFrame } from "./frame.helper.ts";
import { toLimits } from "./limit.helper.ts";
import { createPainting } from "./painting.helper.ts";
import { createResources, deleteResources } from "./resources.helper.ts";
import { createTarget, deleteTarget } from "./target.helper.ts";



/**
 * @description
 * Ask a context how large it lets a texture and a screen be
 *
 * @param gl - The context
 * @returns Its limits
 */
function readLimits(gl: WebGL2RenderingContext): ILimits {
  const textureSize: unknown = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const viewport: unknown = gl.getParameter(gl.MAX_VIEWPORT_DIMS);

  // A context that is lost says nothing of itself. Nothing can be drawn with it then, whatever its size.
  const [width = 0, height = 0] = viewport instanceof Int32Array ? viewport : [];

  return toLimits(Number(textureSize), width, height);
}

/**
 * @description
 * Forget everything the renderer kept on the graphics card, without touching the graphics card.
 * It is what is left to do when the browser took the context away: everything on it is gone already.
 *
 * @param renderer - The renderer
 */
function forgetResources(renderer: IRenderer): void {
  renderer.resources = null;
  renderer.textures.sheets.clear();
  renderer.textures.sprites.clear();
  renderer.textures.previews.clear();
  renderer.textures.buttons.clear();

  for (const screen of renderer.screens) {
    screen.target = null;
    screen.painting = createPainting();
  }
}

/**
 * @description
 * Take everything the renderer keeps off the graphics card, its textures and what its screens are painted into
 * included, and forget it
 *
 * @param renderer - The renderer
 */
function releaseResources(renderer: IRenderer): void {
  const { gl, resources, textures, screens } = renderer;

  // What a lost context held is gone already, and it would only complain about being asked to delete it.
  if (!isNil(resources) && !gl.isContextLost()) {
    for (const texture of [...textures.sheets.values(), ...textures.sprites.values(), ...textures.previews.values(), ...textures.buttons.values()]) {
      gl.deleteTexture(texture.handle);
    }

    for (const screen of screens) {
      if (!isNil(screen.target)) {
        deleteTarget(gl, screen.target);
      }

      screen.painting.blocks.forEach(block => dropBlock(gl, block));
    }

    deleteResources(gl, resources);
  }

  forgetResources(renderer);
}

/**
 * @description
 * Create a renderer for a WebGL2 context, which is all it needs: no extension, and no other kind of context will do.
 * It compiles its two programs and asks the context how large a texture and a screen can be.
 * The canvas, its size and its events stay with whoever made the context. Two of its events matter here.
 * When the canvas says the context is lost, prevent what the browser does by default, or it never brings
 * the context back. When the canvas says the context is restored, call restoreRenderer.
 * A context that is made with an alpha is taken to hold its colors multiplied by it, as a context does unless
 * it is asked otherwise.
 *
 * @param gl - The context, or nothing when the browser gave none
 * @returns The renderer, or an error if there is no context, if it is lost, or if a program does not compile
 */
export function createRenderer(gl: TNullable<WebGL2RenderingContext> | undefined): TResult<RendererError, IRenderer> {
  if (isNil(gl)) {
    return [new RendererError(ERendererErrorCode.UNSUPPORTED, "The renderer draws with WebGL2, and it was handed no context of it"), null];
  }

  if (gl.isContextLost()) {
    return [new RendererError(ERendererErrorCode.CONTEXT_LOST, "The context is lost"), null];
  }

  const [error, resources] = createResources(gl);

  if (error !== null) {
    return [error, null];
  }

  return [null, {
    gl,
    limits: readLimits(gl),
    spare: createFrame(),
    places: new Float32Array(8),
    textures: { sheets: new Map(), sprites: new Map(), previews: new Map(), buttons: new Map() },
    screens: new Set(),
    resources,
    isDisposed: false,
  }];
}

/**
 * @description
 * Take what the renderer keeps on the graphics card, after checking that it can draw.
 * Every function that draws goes through it. When it finds the context lost, the renderer forgets its textures
 * and what its screens were painted into, since the graphics card has let go of them, and draws nothing
 * until it is restored.
 *
 * @param renderer - The renderer
 * @returns What the renderer keeps on the graphics card, or an error if it was disposed of or its context is lost
 */
export function takeResources(renderer: IRenderer): TResult<RendererError, IResources> {
  if (renderer.isDisposed) {
    return [new RendererError(ERendererErrorCode.DISPOSED, "The renderer was disposed of"), null];
  }

  if (renderer.gl.isContextLost()) {
    forgetResources(renderer);
  }

  if (isNil(renderer.resources)) {
    return [new RendererError(ERendererErrorCode.CONTEXT_LOST, "The context was lost, and the renderer was not restored since"), null];
  }

  return [null, renderer.resources];
}

/**
 * @description
 * Make everything the renderer keeps on the graphics card again, once the browser has brought a lost context back.
 * Call it when the canvas says the context is restored. Its programs and its buffers are made again,
 * and so is every screen it had, at the size the screen had.
 * Two things are not kept anywhere but on the graphics card, and are for the caller to supply again:
 * every texture, which the renderer no longer holds under any name, by uploading it again,
 * and the pixels of every screen, which holds nothing, by painting its display list again.
 * The limits of the context are taken to be what they were.
 *
 * @param renderer - The renderer
 * @returns Null when it can draw again, or an error if it was disposed of, the context is still lost,
 * or something cannot be made again
 */
export function restoreRenderer(renderer: IRenderer): TNullable<RendererError> {
  if (renderer.isDisposed) {
    return new RendererError(ERendererErrorCode.DISPOSED, "The renderer was disposed of");
  }

  forgetResources(renderer);

  if (renderer.gl.isContextLost()) {
    return new RendererError(ERendererErrorCode.CONTEXT_LOST, "The context is still lost");
  }

  const [error, resources] = createResources(renderer.gl);

  if (error !== null) {
    return error;
  }

  renderer.resources = resources;

  for (const screen of renderer.screens) {
    const [targetError, target] = createTarget(renderer.gl, screen.width, screen.height);

    // A renderer that cannot be restored whole is left as one that was not restored at all.
    if (targetError !== null) {
      releaseResources(renderer);

      return targetError;
    }

    screen.target = target;
  }

  return null;
}

/**
 * @description
 * Dispose of a renderer: take everything it keeps off the graphics card, its textures and its screens included.
 * Nothing can be drawn with it after that, and disposing of it again does nothing.
 * The context itself is left to whoever made it.
 *
 * @param renderer - The renderer
 */
export function disposeRenderer(renderer: IRenderer): void {
  releaseResources(renderer);

  renderer.screens.clear();
  renderer.isDisposed = true;
}
