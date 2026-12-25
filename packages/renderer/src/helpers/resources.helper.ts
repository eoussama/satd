import type { TResult } from "@eoussama/core";

import type { IResources } from "../types/index.ts";

import { CORNERS, PAINT_ATTRIBUTE, PAINT_FRAGMENT_SHADER, PAINT_VERTEX_SHADER, SAMPLER_NAMES, VIEW_CORNER_ATTRIBUTE, VIEW_FRAGMENT_SHADER, VIEW_VERTEX_SHADER } from "../consts/index.ts";
import { ERendererErrorCode } from "../enums/index.ts";
import { RendererError } from "../errors/index.ts";
import { createProgram } from "./program.helper.ts";



/**
 * @description
 * Set how the texture that is bound is read: one texel at a time, and never past its edge.
 * The shaders read texels by their number and weigh them themselves, so the graphics card filters nothing.
 * A texture that is left as a context makes it expects smaller copies of itself, and reads as nothing without them.
 *
 * @param gl - The context
 */
export function prepareTexture(gl: WebGL2RenderingContext): void {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/**
 * @description
 * Make what the renderer keeps on the graphics card besides textures and screens: its two programs,
 * the corners every quad is drawn from, the buffer of quads, and a texture that holds nothing.
 * Nothing is left on the graphics card when a program fails.
 *
 * @param gl - The context
 * @returns What was made, or an error if a program fails or the context is lost
 */
export function createResources(gl: WebGL2RenderingContext): TResult<RendererError, IResources> {
  const [paintError, paintProgram] = createProgram(gl, PAINT_VERTEX_SHADER, PAINT_FRAGMENT_SHADER);

  if (paintError !== null) {
    return [paintError, null];
  }

  const [viewError, viewProgram] = createProgram(gl, VIEW_VERTEX_SHADER, VIEW_FRAGMENT_SHADER);

  if (viewError !== null) {
    gl.deleteProgram(paintProgram);

    return [viewError, null];
  }

  const corners = gl.createBuffer();
  const quads = gl.createBuffer();
  const paintArray = gl.createVertexArray();
  const viewArray = gl.createVertexArray();
  const blank = gl.createTexture();

  // Each texture of the program that paints is read from the unit of its number, and the screen that is shown from the first.
  gl.useProgram(paintProgram);
  SAMPLER_NAMES.forEach((name, unit) => gl.uniform1i(gl.getUniformLocation(paintProgram, name), unit));
  gl.useProgram(viewProgram);
  gl.uniform1i(gl.getUniformLocation(viewProgram, "u_screen"), 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(CORNERS), gl.STATIC_DRAW);

  gl.bindVertexArray(viewArray);
  gl.enableVertexAttribArray(VIEW_CORNER_ATTRIBUTE);
  gl.vertexAttribPointer(VIEW_CORNER_ATTRIBUTE, 2, gl.FLOAT, false, 0, 0);

  // What is the same for the four corners of a quad is read once for each quad.
  // Where in the buffer of quads it is read from is set for each draw call.
  gl.bindVertexArray(paintArray);
  gl.enableVertexAttribArray(PAINT_ATTRIBUTE.CORNER);
  gl.vertexAttribPointer(PAINT_ATTRIBUTE.CORNER, 2, gl.FLOAT, false, 0, 0);

  for (const attribute of [PAINT_ATTRIBUTE.SPAN, PAINT_ATTRIBUTE.ACROSS, PAINT_ATTRIBUTE.DOWN, PAINT_ATTRIBUTE.SLANT, PAINT_ATTRIBUTE.TINT, PAINT_ATTRIBUTE.MODE]) {
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribDivisor(attribute, 1);
  }

  gl.bindVertexArray(null);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  prepareTexture(gl);

  if (gl.isContextLost()) {
    return [new RendererError(ERendererErrorCode.CONTEXT_LOST, "The context was lost while the renderer was made"), null];
  }

  return [null, {
    paintProgram,
    paintSize: gl.getUniformLocation(paintProgram, "u_size"),
    viewProgram,
    viewUniforms: {
      bounds: gl.getUniformLocation(viewProgram, "u_bounds"),
      canvas: gl.getUniformLocation(viewProgram, "u_canvas"),
      first: gl.getUniformLocation(viewProgram, "u_first"),
      anchor: gl.getUniformLocation(viewProgram, "u_anchor"),
      across: gl.getUniformLocation(viewProgram, "u_across"),
      down: gl.getUniformLocation(viewProgram, "u_down"),
      scale: gl.getUniformLocation(viewProgram, "u_scale"),
      light: gl.getUniformLocation(viewProgram, "u_light"),
      dark: gl.getUniformLocation(viewProgram, "u_dark"),
      square: gl.getUniformLocation(viewProgram, "u_square"),
      grid: gl.getUniformLocation(viewProgram, "u_grid"),
    },
    corners,
    quads,
    quadBytes: 0,
    paintArray,
    viewArray,
    blank,
  }];
}

/**
 * @description
 * Take what the renderer keeps on the graphics card besides textures and screens off it
 *
 * @param gl - The context
 * @param resources - What was made
 */
export function deleteResources(gl: WebGL2RenderingContext, resources: IResources): void {
  gl.deleteProgram(resources.paintProgram);
  gl.deleteProgram(resources.viewProgram);
  gl.deleteBuffer(resources.corners);
  gl.deleteBuffer(resources.quads);
  gl.deleteVertexArray(resources.paintArray);
  gl.deleteVertexArray(resources.viewArray);
  gl.deleteTexture(resources.blank);
}
