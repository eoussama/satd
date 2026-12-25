import type { IPicture } from "@satd/raster";

import type { IDrawState, IVertex } from "../../src/types/target.type.ts";
import type { IModelTexture } from "../../src/types/texture.type.ts";
import type { TRgba } from "./texture.builder.ts";



/**
 * @description
 * What a vertex built for a test holds beside its place in the picture
 */
export interface IVertexValues {

  /**
   * @description
   * What the depth buffer holds for it, from 0 to 1. Halfway if not given.
   */
  readonly depth?: number;

  /**
   * @description
   * How far in front of the camera it is. 1 if not given.
   */
  readonly w?: number;

  /**
   * @description
   * Its color. Opaque white if not given.
   */
  readonly color?: TRgba;

  /**
   * @description
   * Its texture coordinate across its texture. 0 if not given.
   */
  readonly u?: number;

  /**
   * @description
   * Its texture coordinate down its texture. 0 if not given.
   */
  readonly v?: number;

  /**
   * @description
   * How much of a highlight it has, from 0 to 255. None if not given.
   */
  readonly shine?: number;

  /**
   * @description
   * Where it reads the picture it reflects, with what the two are divided by. Nowhere if not given.
   */
  readonly reflected?: readonly [number, number, number];
}

/**
 * @description
 * Build a vertex that lands on a chosen place of the picture, as the graphics card takes it before it divides
 * by the distance
 *
 * @param column - The column it lands in
 * @param row - The row it lands in
 * @param values - What it holds beside its place
 * @returns The vertex
 */
export function buildVertex(column: number, row: number, values: IVertexValues = {}): IVertex {
  const { depth = 0.5, w = 1, color = [255, 255, 255, 255], u = 0, v = 0, shine = 0, reflected: [reflectionU, reflectionV, reflectionW] = [0, 0, 0] } = values;
  const [red, green, blue, alpha] = color;

  return { x: (column - 128) / 128 * w, y: (128 - row) / 128 * w, z: depth * w, w, red, green, blue, alpha, u, v, shine, reflectionU, reflectionV, reflectionW };
}

/**
 * @description
 * Build how the graphics card is set: nothing is blended, no texture is read and no face is culled, unless told otherwise
 *
 * @param values - What differs from that
 * @returns The state
 */
export function buildState(values: Partial<IDrawState> = {}): IDrawState {
  return { texture: null, reflection: null, isBlended: false, alphaReference: 0, cullsBackFaces: false, ...values };
}

/**
 * @description
 * Build a state that multiplies every pixel by a texture
 *
 * @param texture - The texture
 * @returns The state
 */
export function buildTexturedState(texture: IModelTexture): IDrawState {
  return buildState({ texture });
}

/**
 * @description
 * Read a pixel of what was rendered
 *
 * @param target - What was rendered into
 * @param column - The column of the pixel
 * @param row - The row of the pixel
 * @returns Its red, green, blue and alpha
 */
export function readPixel(target: Pick<IPicture, "pixels">, column: number, row: number): ReadonlyArray<number> {
  return [...target.pixels.subarray((row * 256 + column) * 4, (row * 256 + column) * 4 + 4)];
}

/**
 * @description
 * List the pixels of what was rendered that are not of a given color, as their column and their row
 *
 * @param target - What was rendered into
 * @param background - The color that was not drawn over
 * @returns The pixels, row by row from the top left
 */
export function listDrawn(target: Pick<IPicture, "pixels">, background: TRgba): ReadonlyArray<readonly [number, number]> {
  const drawn: Array<readonly [number, number]> = [];

  for (let index = 0; index < 256 * 256; index++) {
    if (background.some((channel, place) => target.pixels[index * 4 + place] !== channel)) {
      drawn.push([index % 256, Math.floor(index / 256)]);
    }
  }

  return drawn;
}
