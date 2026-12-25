import type { TNullable } from "@eoussama/core";

import type { IClipPoint } from "./point.type.ts";
import type { ISceneReflection } from "./scene.type.ts";
import type { IModelTexture } from "./texture.type.ts";



/**
 * @description
 * What a model is rendered into: the texture of 256 by 256 the client makes for a preview, and the depth buffer
 * all previews share
 */
export interface ITarget {

  /**
   * @description
   * The pixels of the texture row by row from the top left, 4 bytes each: red, green, blue and alpha.
   * The color is plain, not multiplied by the alpha.
   */
  readonly pixels: Uint8Array<ArrayBuffer>;

  /**
   * @description
   * What the depth buffer holds for each pixel, in the same order: 0 on the near plane, and all its bits on the far one
   */
  readonly depth: Uint32Array;
}

/**
 * @description
 * A vertex as the graphics card takes it: where it is, the color the light gave it, and where it reads its texture
 */
export interface IVertex extends IClipPoint {

  /**
   * @description
   * The red of the vertex, from 0 to 255
   */
  readonly red: number;

  /**
   * @description
   * The green of the vertex, from 0 to 255
   */
  readonly green: number;

  /**
   * @description
   * The blue of the vertex, from 0 to 255
   */
  readonly blue: number;

  /**
   * @description
   * The alpha of the vertex, from 0 to 255
   */
  readonly alpha: number;

  /**
   * @description
   * The texture coordinate of the vertex across its texture
   */
  readonly u: number;

  /**
   * @description
   * The texture coordinate of the vertex down its texture
   */
  readonly v: number;

  /**
   * @description
   * How much of a highlight the vertex has, from 0 to 255. It is added to the red, the green and the blue alike
   * once a pixel has been multiplied by its texture.
   */
  readonly shine: number;

  /**
   * @description
   * Where the vertex reads the picture its surface reflects, across it, times the third of these three
   */
  readonly reflectionU: number;

  /**
   * @description
   * Where the vertex reads that picture, down it, times the third of these three
   */
  readonly reflectionV: number;

  /**
   * @description
   * What the other two are divided by at each pixel. It is 1 for a picture that is read by texture coordinates.
   */
  readonly reflectionW: number;
}

/**
 * @description
 * How the graphics card is set while a mesh is drawn
 */
export interface IDrawState {

  /**
   * @description
   * The texture every pixel is multiplied by, alpha included, or null to draw the color of the vertices alone
   */
  readonly texture: TNullable<IModelTexture>;

  /**
   * @description
   * The reflection that is laid over what the texture leaves, or null for none
   */
  readonly reflection: TNullable<ISceneReflection>;

  /**
   * @description
   * Whether what is drawn is blended over what is behind it by its alpha. Otherwise it replaces it, alpha included.
   */
  readonly isBlended: boolean;

  /**
   * @description
   * The threshold of the alpha test, which comes with blending: a pixel whose alpha, from 0 to 255, is not above it
   * is dropped, and writes no depth either
   */
  readonly alphaReference: number;

  /**
   * @description
   * Whether a triangle whose vertices run clockwise in the picture is dropped
   */
  readonly cullsBackFaces: boolean;
}
