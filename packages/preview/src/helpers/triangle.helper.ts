import type { IColorChannels } from "@satd/model";

import type { IDrawState, ISceneReflection, ITarget, IVertex } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { blendChannel, BYTES_PER_PIXEL, CHANNEL_MAX, roundChannel, tintChannel } from "@satd/raster";

import { DEPTH_MAX, PREVIEW_SIZE } from "../consts/index.ts";
import { EReflection } from "../enums/index.ts";
import { toPicturePoint } from "./camera.helper.ts";
import { clipTriangle } from "./clip.helper.ts";
import { sampleTexture, usesTextureLevels } from "./texture.helper.ts";



/**
 * @description
 * A vertex in the picture, once the graphics card has divided by its distance.
 * What a pixel takes from its vertices is found evenly across the picture only for a value that was divided
 * by the distance too, so each such value is kept divided, beside one over the distance.
 */
interface IScreenVertex {

  /**
   * @description
   * The column of the vertex, where a whole number is the center of a pixel
   */
  readonly x: number;

  /**
   * @description
   * The row of the vertex, where a whole number is the center of a pixel
   */
  readonly y: number;

  /**
   * @description
   * What the depth buffer holds for the vertex, from 0 to 1
   */
  readonly z: number;

  /**
   * @description
   * One over the distance of the vertex
   */
  readonly q: number;

  /**
   * @description
   * The red, the green, the blue and the alpha of the vertex, its two texture coordinates, how much of a highlight
   * it has and the three numbers it reads its reflection by, in that order, each divided by the distance
   */
  readonly values: readonly [number, number, number, number, number, number, number, number, number, number];
}

/**
 * @description
 * How a value changes from one pixel to the next, across the picture and down it
 */
interface IGradient {

  /**
   * @description
   * How much the value grows from a pixel to the one on its right
   */
  readonly across: number;

  /**
   * @description
   * How much the value grows from a pixel to the one below it
   */
  readonly down: number;
}

/**
 * @description
 * Bring a vertex into the picture
 *
 * @param vertex - The vertex, in front of the near plane
 * @returns The vertex in the picture
 */
function toScreenVertex(vertex: IVertex): IScreenVertex {
  const { column, row, depth } = toPicturePoint(vertex);
  const q = 1 / vertex.w;

  return {
    x: column,
    y: row,
    z: depth,
    q,
    values: [
      vertex.red * q,
      vertex.green * q,
      vertex.blue * q,
      vertex.alpha * q,
      vertex.u * q,
      vertex.v * q,
      vertex.shine * q,
      vertex.reflectionU * q,
      vertex.reflectionV * q,
      vertex.reflectionW * q,
    ],
  };
}

/**
 * @description
 * Find on which side of an edge a place lies, and how far from it: twice the area of the triangle the edge
 * and the place make. For a triangle whose corners run clockwise in the picture it is above 0 inside.
 *
 * @param from - Where the edge starts
 * @param to - Where the edge ends
 * @param x - The column of the place
 * @param y - The row of the place
 * @returns Twice the area, with the sign of the side
 */
function edge(from: IScreenVertex, to: IScreenVertex, x: number, y: number): number {
  return (to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x);
}

/**
 * @description
 * Tell whether the center of a pixel counts as inside an edge of a triangle whose corners run clockwise.
 * A center that lies exactly on an edge is inside only for a top edge, which is level with the triangle below it,
 * and for a left edge, which runs upward. That is Direct3D's fill rule: two triangles that share an edge
 * draw no pixel twice and leave none out, and it is the rule the painting of a display list fills a rectangle by.
 *
 * @param side - On which side of the edge the center lies, and how far from it
 * @param from - Where the edge starts
 * @param to - Where the edge ends
 * @returns True if the pixel is drawn as far as this edge goes, false otherwise
 */
function isInside(side: number, from: IScreenVertex, to: IScreenVertex): boolean {
  return side > 0 || (side === 0 && (to.y < from.y || (to.y === from.y && to.x > from.x)));
}

/**
 * @description
 * Find how a value that changes evenly over a triangle changes from one pixel to the next
 *
 * @param corners - The corners of the triangle, running clockwise in the picture
 * @param values - The value at each corner
 * @param area - Twice the area of the triangle
 * @returns How much the value grows across the picture and down it
 */
function toGradient(corners: readonly [IScreenVertex, IScreenVertex, IScreenVertex], values: readonly [number, number, number], area: number): IGradient {
  const [first, second, third] = corners;
  const toSecond = values[1] - values[0];
  const toThird = values[2] - values[0];

  return {
    across: (toSecond * (third.y - first.y) - toThird * (second.y - first.y)) / area,
    down: (toThird * (second.x - first.x) - toSecond * (third.x - first.x)) / area,
  };
}

/**
 * @description
 * Lay a channel of a reflection over the same channel of what is drawn: added to it, and held to all of it,
 * or blended over it
 *
 * @param reflection - The reflection
 * @param channel - The channel of what is drawn, from 0 to 255
 * @param texel - The channel of the picture that is reflected, from 0 to 255
 * @returns The channel with the reflection over it, which is not rounded
 */
function reflectChannel(reflection: ISceneReflection, channel: number, texel: number): number {
  const { kind, strength } = reflection;

  return kind === EReflection.ADDED ? Math.min(channel + texel * strength, CHANNEL_MAX) : channel + (texel - channel) * strength;
}

/**
 * @description
 * Fill a triangle of the picture: every pixel whose center lies inside it, each with what it takes from the three
 * corners by how near it is to each. A value is found evenly across the picture for what was divided by the distance,
 * and divided back for the pixel, which is what keeps a texture straight on a face that leans away.
 * A pixel is multiplied by its texture, a reflection is laid over what that gives, and a highlight is added last.
 * None of the two changes the alpha. When the mesh is blended, a pixel whose alpha is not above the threshold
 * is dropped. A pixel that lies deeper than what the depth buffer holds is dropped too, and one at the same depth
 * is drawn: the depth of a pixel is held in the 24 bits of the buffer, as the step nearest to it.
 * What is left is blended over the picture by its alpha, all four channels alike, or replaces it,
 * and writes its depth either way.
 * See "State" and "Alpha" in docs/models.md.
 *
 * @param target - What the model is rendered into
 * @param triangle - The three corners of the triangle, in the picture
 * @param state - How the graphics card is set
 */
function fillTriangle(target: ITarget, triangle: readonly [IScreenVertex, IScreenVertex, IScreenVertex], state: IDrawState): void {
  const turn = edge(triangle[0], triangle[1], triangle[2].x, triangle[2].y);

  // A triangle with no area covers no center, and one that holds what is not a number has no side to be on.
  if (!(Math.abs(turn) > 0) || !Number.isFinite(turn) || (turn > 0 && state.cullsBackFaces)) {
    return;
  }

  const corners: readonly [IScreenVertex, IScreenVertex, IScreenVertex] = turn > 0 ? triangle : [triangle[0], triangle[2], triangle[1]];
  const [first, second, third] = corners;
  const area = Math.abs(turn);
  const { texture, reflection } = state;
  const levels = isDefined(texture) && usesTextureLevels(texture) ? texture.levels[0] : undefined;
  const alongU = toGradient(corners, [first.values[4], second.values[4], third.values[4]], area);
  const alongV = toGradient(corners, [first.values[5], second.values[5], third.values[5]], area);
  const alongQ = toGradient(corners, [first.q, second.q, third.q], area);
  const left = Math.max(Math.ceil(Math.min(first.x, second.x, third.x)), 0);
  const right = Math.min(Math.floor(Math.max(first.x, second.x, third.x)), PREVIEW_SIZE - 1);
  const top = Math.max(Math.ceil(Math.min(first.y, second.y, third.y)), 0);
  const bottom = Math.min(Math.floor(Math.max(first.y, second.y, third.y)), PREVIEW_SIZE - 1);

  const [r1, g1, b1, a1, u1, v1, s1, i1, j1, k1] = first.values;
  const [r2, g2, b2, a2, u2, v2, s2, i2, j2, k2] = second.values;
  const [r3, g3, b3, a3, u3, v3, s3, i3, j3, k3] = third.values;
  const isShiny = s1 > 0 || s2 > 0 || s3 > 0;

  for (let row = top; row <= bottom; row++) {
    for (let column = left; column <= right; column++) {
      const toFirst = edge(second, third, column, row);
      const toSecond = edge(third, first, column, row);
      const toThird = edge(first, second, column, row);

      if (!isInside(toFirst, second, third) || !isInside(toSecond, third, first) || !isInside(toThird, first, second)) {
        continue;
      }

      // What was divided by the distance is found evenly across the picture, and divided back by one over the distance.
      const scale = 1 / (toFirst * first.q + toSecond * second.q + toThird * third.q);
      const q = 1 / (scale * area);
      let red = (toFirst * r1 + toSecond * r2 + toThird * r3) * scale;
      let green = (toFirst * g1 + toSecond * g2 + toThird * g3) * scale;
      let blue = (toFirst * b1 + toSecond * b2 + toThird * b3) * scale;
      let alpha = (toFirst * a1 + toSecond * a2 + toThird * a3) * scale;

      if (isDefined(texture)) {
        const u = (toFirst * u1 + toSecond * u2 + toThird * u3) * scale;
        const v = (toFirst * v1 + toSecond * v2 + toThird * v3) * scale;

        // How many texels of the full size the pixel covers, along the longer of its two sides.
        const footprint = isNil(levels)
          ? 1
          : Math.max(
              Math.hypot((alongU.across - u * alongQ.across) / q * levels.width, (alongV.across - v * alongQ.across) / q * levels.height),
              Math.hypot((alongU.down - u * alongQ.down) / q * levels.width, (alongV.down - v * alongQ.down) / q * levels.height),
            );
        const texel = sampleTexture(texture, u, v, footprint);

        red = tintChannel(texel.red, red);
        green = tintChannel(texel.green, green);
        blue = tintChannel(texel.blue, blue);
        alpha = tintChannel(texel.alpha, alpha);
      }

      if (isDefined(reflection)) {
        const divisor = toFirst * k1 + toSecond * k2 + toThird * k3;

        // A face that is seen from its very edge has nowhere to read its reflection.
        if (divisor !== 0) {
          const texel: IColorChannels = sampleTexture(reflection.texture, (toFirst * i1 + toSecond * i2 + toThird * i3) / divisor, (toFirst * j1 + toSecond * j2 + toThird * j3) / divisor, 1);

          red = reflectChannel(reflection, red, texel.red);
          green = reflectChannel(reflection, green, texel.green);
          blue = reflectChannel(reflection, blue, texel.blue);
        }
      }

      if (isShiny) {
        const shine = (toFirst * s1 + toSecond * s2 + toThird * s3) * scale;

        red = Math.min(red + shine, CHANNEL_MAX);
        green = Math.min(green + shine, CHANNEL_MAX);
        blue = Math.min(blue + shine, CHANNEL_MAX);
      }

      const index = row * PREVIEW_SIZE + column;
      const depth = Math.min(Math.max(Math.floor((toFirst * first.z + toSecond * second.z + toThird * third.z) / area * DEPTH_MAX + 0.5), 0), DEPTH_MAX);

      if ((state.isBlended && !(alpha > state.alphaReference)) || !(depth <= (target.depth[index] ?? 0))) {
        continue;
      }

      const offset = index * BYTES_PER_PIXEL;
      const { pixels } = target;

      if (state.isBlended) {
        pixels[offset] = blendChannel(red, pixels[offset] ?? 0, alpha);
        pixels[offset + 1] = blendChannel(green, pixels[offset + 1] ?? 0, alpha);
        pixels[offset + 2] = blendChannel(blue, pixels[offset + 2] ?? 0, alpha);
        pixels[offset + 3] = blendChannel(alpha, pixels[offset + 3] ?? 0, alpha);
      }
      else {
        pixels[offset] = roundChannel(red);
        pixels[offset + 1] = roundChannel(green);
        pixels[offset + 2] = roundChannel(blue);
        pixels[offset + 3] = roundChannel(alpha);
      }

      target.depth[index] = depth;
    }
  }
}

/**
 * @description
 * Draw a triangle into the picture of a model preview, the way a graphics card does under Direct3D 9:
 * cut at the near and the far plane, dropped when it faces away and back faces are culled, and filled
 * by the centers of the pixels it covers. Nothing is snapped to a grid finer than the pixels, as a graphics card
 * snaps a corner, and nothing is smoothed: the target is a plain texture.
 *
 * @param target - What the model is rendered into
 * @param vertices - The three corners of the triangle, as the graphics card takes them
 * @param state - How the graphics card is set
 */
export function drawTriangle(target: ITarget, vertices: readonly [IVertex, IVertex, IVertex], state: IDrawState): void {
  const [first, second, ...others] = clipTriangle(vertices).map(toScreenVertex);

  // What is left of a triangle that was cut is a fan of triangles around its first corner.
  if (isDefined(first) && isDefined(second)) {
    others.reduce((before, third) => {
      fillTriangle(target, [first, before, third], state);

      return third;
    }, second);
  }
}
