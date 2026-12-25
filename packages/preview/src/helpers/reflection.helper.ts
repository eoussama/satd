import type { TNullable } from "@eoussama/core";
import type { IVector3 } from "@satd/model";
import type { IMaterial, IMatrix } from "@satd/models";

import type { IModelTexture, ISceneReflection } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { EAddressMode, EFilterMode } from "@satd/assets";
import { CHANNEL_MAX } from "@satd/raster";

import { ADDED_REFLECTION_LEVEL, BLENDED_REFLECTION_LEVEL, BLENDED_REFLECTION_PREFIX, GLOSS_SCALE, REFLECTION_LEAN, REFLECTION_SPAN } from "../consts/index.ts";
import { EReflection } from "../enums/index.ts";
import { findModelTexture } from "./texture.helper.ts";



/**
 * @description
 * How a material lays its reflection that has a picture to reflect and says no more: once, as far as the vehicle moves, in full
 */
const PLAIN_LAY = { scaleU: 1, scaleV: 1, slideU: 1, slideV: 1, shininess: 1 };

/**
 * @description
 * Where a vertex reads the picture its surface reflects: across it, down it, and what a pixel divides the two by
 */
type TReflected = readonly [number, number, number];

/**
 * @description
 * Keep a number the way the game keeps how a reflection is laid: in one byte with a sign, in steps of an eighth
 *
 * @param value - The number, as the model file holds it
 * @returns The number the game goes by
 */
function toEighths(value: number): number {
  return (Math.trunc(value * 8) << 24 >> 24) / 8;
}

/**
 * @description
 * Find how far a picture that is added to a surface has slid along one axis, by where the vehicle stands on the map.
 * A material whose picture does not slide has it where it would be read.
 *
 * @param position - Where the vehicle stands along that axis
 * @param slide - How fast the picture slides along that axis
 * @returns How far the picture is moved, as a share of its length
 */
function toAddedSlide(position: number, slide: number): number {
  const share = position / (slide * REFLECTION_SPAN);

  return Number.isFinite(share) ? Math.trunc(share) - share : 0;
}

/**
 * @description
 * Find where a vehicle stands in the stretch of the map its paint reflects along one axis: the picture runs forth
 * over one stretch and back over the next
 *
 * @param position - Where the vehicle stands along that axis
 * @param slide - How fast the picture slides along that axis
 * @returns How far along the picture the vehicle stands, from 0 to 1
 */
function toFold(position: number, slide: number): number {
  const share = position / (slide * REFLECTION_SPAN);
  const rest = Math.abs(Math.trunc(share) - share);

  return Math.trunc(share) % 2 === 0 ? 1 - rest : rest;
}

/**
 * @description
 * Find how far a picture that is blended over a surface has slid. Across the picture it goes by how far the vehicle has come
 * since it was drawn last, which for one that was just made is all the way from the middle of the map,
 * and the other way round for one that faces away from where it came to. Down the picture it goes by how the vehicle leans.
 * The game works the first out once a frame for each geometry, so any other atomic that shows the same geometry has none.
 *
 * @param placement - Where the vehicle stands
 * @param slides - How fast the picture slides along the two axes of the map
 * @param isFirst - Whether the atomic is the first of its geometry that is drawn
 * @returns How far the picture is moved, across it and down it
 */
function toBlendedSlide(placement: IMatrix, slides: readonly [number, number], isFirst: boolean): readonly [number, number] {
  const { position, up, at } = placement;
  const [slideU, slideV] = slides;
  const travelled = Math.abs(toFold(position.x, slideU) + toFold(position.y, slideV) - toFold(0, slideU) - toFold(0, slideV));
  const isBackwards = up.x * position.x + up.y * position.y < 0;
  const across = isBackwards ? travelled : 0 - travelled;
  const lean = Math.min(Math.max(at.x + at.y, 0), REFLECTION_LEAN);

  return [isFirst && Number.isFinite(across) ? across : 0, at.z < 0 ? 1 - lean : lean];
}

/**
 * @description
 * Give the reflection on a material of a vehicle as the game draws it. The engine's own effect of the material names
 * the picture, and the game's chunk says how it is laid, which counts as plain for a material without one.
 * A picture whose name starts with an x is blended over the material by its second set of texture coordinates,
 * always as much, and any other is added to it by the way it faces, as much as the material is shiny.
 * Both show as far as the place of the vehicle is lit. The game keeps the numbers of the chunk in a byte each.
 * See "Reflections" in docs/models.md.
 *
 * @param material - The material, as the model file holds it
 * @param dictionaries - The textures of the dictionaries of the vehicle, in the order the game looks in them
 * @param measure - How lit the place of the vehicle is
 * @param placement - Where the vehicle stands
 * @param isFirst - Whether the atomic is the first of its geometry that is drawn
 * @returns The reflection, or null for a material that has none, or whose picture is in none of the dictionaries
 */
export function toReflection(material: IMaterial, dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>, measure: number, placement: IMatrix, isFirst: boolean): TNullable<ISceneReflection> {
  const name = material.environmentMap?.texture?.name;
  const picture = isNil(name) ? null : findModelTexture(dictionaries, name);
  const lay = material.reflection ?? PLAIN_LAY;
  const shininess = (Math.trunc(lay.shininess * CHANNEL_MAX) & CHANNEL_MAX) / CHANNEL_MAX;

  if (isNil(picture) || shininess === 0) {
    return null;
  }

  const isBlended = picture.name.startsWith(BLENDED_REFLECTION_PREFIX);
  const slides = [toEighths(lay.slideU), toEighths(lay.slideV)] as const;
  const level = isBlended ? BLENDED_REFLECTION_LEVEL : shininess * ADDED_REFLECTION_LEVEL;

  return {
    kind: isBlended ? EReflection.BLENDED : EReflection.ADDED,
    texture: { ...picture, filterMode: EFilterMode.LINEAR, addressU: EAddressMode.WRAP, addressV: EAddressMode.WRAP },
    strength: Math.min(Math.trunc(measure * GLOSS_SCALE * level), CHANNEL_MAX) / CHANNEL_MAX,
    scale: [toEighths(lay.scaleU), toEighths(lay.scaleV)],
    slide: isBlended
      ? toBlendedSlide(placement, slides, isFirst)
      : [toAddedSlide(placement.position.x, slides[0]), toAddedSlide(placement.position.y, slides[1])],
  };
}

/**
 * @description
 * Find where a vertex reads the picture its surface reflects. A picture that is added is read by the way the surface faces
 * in the space of the camera, which looks south: to the right of the picture, up, and away from the viewer.
 * The first two are divided by the third at each pixel, as the engine has Direct3D do it, so the picture is stretched
 * without end where a surface turns out of sight. A picture that is blended is read by the second set of texture coordinates.
 * See "Reflections" in docs/models.md.
 *
 * @param reflection - The reflection
 * @param normal - The normal of the vertex in the game's world, or null for a geometry without normals
 * @param coordinate - The second texture coordinate of the vertex, or null for a geometry without a second set of them
 * @returns Where the vertex reads the picture, or null when it has nothing to read it by and shows no reflection
 */
export function reflectVertex(reflection: ISceneReflection, normal: TNullable<IVector3>, coordinate: TNullable<readonly [number, number]>): TNullable<TReflected> {
  const { kind, scale: [scaleU, scaleV], slide: [slideU, slideV] } = reflection;

  if (kind === EReflection.BLENDED) {
    return isNil(coordinate) ? null : [coordinate[0] + slideU, coordinate[1] + slideV, 1];
  }

  return isNil(normal) ? null : [slideU * -normal.y - normal.x * scaleU, slideV * -normal.y + normal.z * scaleV, -normal.y];
}
