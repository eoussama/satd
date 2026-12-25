import type { TNullable } from "@eoussama/core";
import type { IRectangle } from "@satd/layout";

import type { IBatch, IBlock, IBlockStore, IResources } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

import { ACROSS_OFFSET, DOWN_OFFSET, DRAW_GAP, MODE_OFFSET, QUAD_BYTES, SLANT_OFFSET, SPAN_OFFSET, TEXTURE_UNITS, TINT_OFFSET } from "../consts/index.ts";
import { EPaintAttribute } from "../enums/index.ts";



/**
 * @description
 * How many bytes a number of a quad takes
 */
const FLOAT_BYTES = 4;

/**
 * @description
 * Say where in the buffer of quads the graphics card reads what is the same for the four corners of a quad,
 * from a quad on. WebGL2 has no way to start a draw call at a quad other than the first that is read.
 *
 * @param gl - The context
 * @param store - What the graphics card holds of the block, whose array and buffer are bound
 * @param first - The first quad that is read
 */
function pointQuads(gl: WebGL2RenderingContext, store: IBlockStore, first: number): void {
  const start = first * QUAD_BYTES;

  gl.vertexAttribPointer(EPaintAttribute.SPAN, 4, gl.FLOAT, false, QUAD_BYTES, start + SPAN_OFFSET * FLOAT_BYTES);
  gl.vertexAttribPointer(EPaintAttribute.ACROSS, 4, gl.FLOAT, false, QUAD_BYTES, start + ACROSS_OFFSET * FLOAT_BYTES);
  gl.vertexAttribPointer(EPaintAttribute.DOWN, 4, gl.FLOAT, false, QUAD_BYTES, start + DOWN_OFFSET * FLOAT_BYTES);
  gl.vertexAttribPointer(EPaintAttribute.SLANT, 4, gl.FLOAT, false, QUAD_BYTES, start + SLANT_OFFSET * FLOAT_BYTES);
  gl.vertexAttribPointer(EPaintAttribute.TINT, 4, gl.UNSIGNED_BYTE, false, QUAD_BYTES, start + TINT_OFFSET);
  // The four bytes that say how a quad is painted are small whole numbers, which the shader takes as they are.
  gl.vertexAttribIPointer(EPaintAttribute.MODE, 4, gl.BYTE, QUAD_BYTES, start + MODE_OFFSET);

  store.pointed = first;
}

/**
 * @description
 * Make what the graphics card holds of a block: a buffer with no room yet, and how the program that paints reads it.
 * The array and the buffer are left bound.
 *
 * @param gl - The context
 * @param resources - What the renderer keeps on the graphics card
 * @returns What was made
 */
function createStore(gl: WebGL2RenderingContext, resources: IResources): IBlockStore {
  const store: IBlockStore = { buffer: gl.createBuffer(), bytes: 0, array: gl.createVertexArray(), pointed: 0 };

  gl.bindVertexArray(store.array);
  gl.bindBuffer(gl.ARRAY_BUFFER, resources.corners);
  gl.enableVertexAttribArray(EPaintAttribute.CORNER);
  gl.vertexAttribPointer(EPaintAttribute.CORNER, 2, gl.FLOAT, false, 0, 0);

  // What is the same for the four corners of a quad is read once for each quad.
  gl.bindBuffer(gl.ARRAY_BUFFER, store.buffer);

  for (const attribute of [EPaintAttribute.SPAN, EPaintAttribute.ACROSS, EPaintAttribute.DOWN, EPaintAttribute.SLANT, EPaintAttribute.TINT, EPaintAttribute.MODE]) {
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribDivisor(attribute, 1);
  }

  pointQuads(gl, store, 0);

  return store;
}

/**
 * @description
 * Hand the graphics card the quads of a block it does not have as they are, and none of the others
 *
 * @param gl - The context
 * @param resources - What the renderer keeps on the graphics card
 * @param block - The block
 */
export function sendBlock(gl: WebGL2RenderingContext, resources: IResources, block: IBlock): void {
  const { frame, quads } = block;

  if (block.staleFrom >= block.staleTo) {
    return;
  }

  block.store ??= createStore(gl, resources);
  gl.bindBuffer(gl.ARRAY_BUFFER, block.store.buffer);

  // A buffer that is given more room holds nothing of what it held.
  if (block.store.bytes < quads * QUAD_BYTES) {
    gl.bufferData(gl.ARRAY_BUFFER, frame.data.byteLength, gl.DYNAMIC_DRAW);
    block.store.bytes = frame.data.byteLength;
    block.staleFrom = 0;
    block.staleTo = quads;
  }

  gl.bufferSubData(gl.ARRAY_BUFFER, block.staleFrom * QUAD_BYTES, frame.bytes, block.staleFrom * QUAD_BYTES, (block.staleTo - block.staleFrom) * QUAD_BYTES);
  block.staleFrom = 0;
  block.staleTo = 0;
}

/**
 * @description
 * Take what the graphics card holds of a block off it
 *
 * @param gl - The context
 * @param block - The block
 */
export function dropBlock(gl: WebGL2RenderingContext, block: IBlock): void {
  if (isDefined(block.store)) {
    gl.deleteBuffer(block.store.buffer);
    gl.deleteVertexArray(block.store.array);
    block.store = null;
  }
}

/**
 * @description
 * Check if two rectangles share a pixel
 *
 * @param one - A rectangle, by the pixels it holds
 * @param other - Another
 * @returns True if a pixel lies in both, false otherwise
 */
function isTouching(one: IRectangle, other: IRectangle): boolean {
  return one.left < other.right && other.left < one.right && one.top < other.bottom && other.top < one.bottom;
}

/**
 * @description
 * List the draw calls that paint what of a block reaches into some parts of a screen.
 * A draw call that starts further on in the buffer costs more than a few quads that paint nothing,
 * so runs that reach into the parts are drawn in one call with the ones between them, unless those are many.
 *
 * @param block - The block
 * @param areas - The parts of the screen
 * @returns The draw calls, in the order they are painted
 */
export function listDraws(block: IBlock, areas: ReadonlyArray<IRectangle>): Array<IBatch> {
  const draws: Array<IBatch> = [];
  let index = 0;

  for (const { first, count, textures } of block.frame.batches.slice(0, block.batches)) {
    let last: TNullable<IBatch> = null;

    for (let run = block.runs[index]; run !== undefined && run.first < first + count; run = block.runs[++index]) {
      const { area } = run;

      if (area === null || !areas.some(part => isTouching(area, part))) {
        continue;
      }

      if (last !== null && run.first - last.first - last.count <= DRAW_GAP) {
        last.count = run.first + run.count - last.first;
      }
      else {
        last = { first: run.first, count: run.count, textures };
        draws.push(last);
      }
    }
  }

  return draws;
}

/**
 * @description
 * Draw blocks one after the other, all of each or what of it reaches into some parts of a screen.
 * The program that paints is taken to be in use, and what is drawn to, which of its pixels, and how it is blended to be set.
 *
 * @param gl - The context
 * @param resources - What the renderer keeps on the graphics card
 * @param blocks - The blocks, in the order they are painted
 * @param areas - The parts of the screen, or null for all of it
 */
export function drawBlocks(gl: WebGL2RenderingContext, resources: IResources, blocks: ReadonlyArray<IBlock>, areas: TNullable<ReadonlyArray<IRectangle>>): void {
  const bound = Array.from<WebGLTexture>({ length: TEXTURE_UNITS }).fill(resources.blank);

  // No unit is left with a texture that was dropped, or with a screen that is being painted.
  for (const [unit, texture] of bound.entries()) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  }

  for (const block of blocks) {
    const { store } = block;
    const draws = isNil(areas) ? block.frame.batches.slice(0, block.batches) : listDraws(block, areas);

    if (isNil(store) || draws.length === 0) {
      continue;
    }

    gl.bindVertexArray(store.array);

    for (const { first, count, textures } of draws) {
      for (const [unit, { handle }] of textures.entries()) {
        if (bound[unit] !== handle) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, handle);
          bound[unit] = handle;
        }
      }

      if (store.pointed !== first) {
        gl.bindBuffer(gl.ARRAY_BUFFER, store.buffer);
        pointQuads(gl, store, first);
      }

      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }
  }

  gl.bindVertexArray(null);
}
