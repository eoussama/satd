import type { TNullable } from "@eoussama/core";
import type { IColorChannels, IVector3 } from "@satd/model";

import type { ILights, ISceneMaterial } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EGeometryFlag } from "@satd/models";
import { CHANNEL_MAX } from "@satd/raster";



/**
 * @description
 * What a vertex with nothing to light it comes out as: black, and opaque
 */
const UNLIT: IColorChannels = { red: 0, green: 0, blue: 0, alpha: CHANNEL_MAX };

/**
 * @description
 * Find the color a material tints its geometry with: its own, when the geometry says that materials tint it
 * and the color is not opaque white. The engine compares all four bytes, so a white that is not opaque tints too.
 *
 * @param flags - The flags of the geometry
 * @param material - The material
 * @returns The color, or null when the material tints nothing
 */
function findTint(flags: number, material: ISceneMaterial): TNullable<IColorChannels> {
  const { red, green, blue, alpha } = material.color;
  const isWhite = red === CHANNEL_MAX && green === CHANNEL_MAX && blue === CHANNEL_MAX && alpha === CHANNEL_MAX;

  return (flags & EGeometryFlag.MODULATE) !== 0 && !isWhite ? material.color : null;
}

/**
 * @description
 * Hold a channel to what a pixel can show, from nothing to all of it, and give it from 0 to 255
 *
 * @param value - The channel, where 1 is all of it
 * @returns The channel from 0 to 255, which is not rounded
 */
function toChannel(value: number): number {
  return Math.min(Math.max(value, 0), 1) * CHANNEL_MAX;
}

/**
 * @description
 * Work out the color of a vertex, the way Direct3D lights one with the material the engine hands it.
 * A geometry that is lit gives back its material's share of the ambient light, which is not held to 1 before
 * the end, and of the sun on the side turned to it. The color of the vertex adds to that, and the color
 * of a material that tints its geometry multiplies all of it. A geometry that is not lit shows its vertex colors
 * as they are, times that color, and is black when it has none. Each channel is held to all of it at the end.
 * See "Light" in docs/models.md, whose four rows these are.
 *
 * @param flags - The flags of the geometry, as a set of the bits of EGeometryFlag
 * @param material - The material the vertex is drawn with
 * @param normal - The normal of the vertex in the game's world, or null for a geometry without normals
 * @param color - The color of the vertex, or null for a geometry without vertex colors
 * @param lights - The lights of the world
 * @returns The red, the green, the blue and the alpha of the vertex, from 0 to 255, which are not rounded
 */
export function lightVertex(flags: number, material: ISceneMaterial, normal: TNullable<IVector3>, color: TNullable<IColorChannels>, lights: ILights): IColorChannels {
  const tint = findTint(flags, material);
  const share = (channel: number): number => isDefined(tint) ? channel / CHANNEL_MAX : 1;

  if ((flags & EGeometryFlag.LIGHT) === 0) {
    return isNil(color)
      ? UNLIT
      : { red: color.red * share(tint?.red ?? 0), green: color.green * share(tint?.green ?? 0), blue: color.blue * share(tint?.blue ?? 0), alpha: color.alpha * share(tint?.alpha ?? 0) };
  }

  const { ambient, sun } = lights;
  const facing = isDefined(sun) && isDefined(normal) ? Math.max(0, normal.x * sun.direction.x + normal.y * sun.direction.y + normal.z * sun.direction.z) : 0;
  const light = (around: number, direct: number, own: number, paint: number): number => {
    return toChannel((material.ambient * around + material.diffuse * facing * direct + own / CHANNEL_MAX) * share(paint));
  };

  return {
    red: light(ambient.red, sun?.color.red ?? 0, color?.red ?? 0, tint?.red ?? 0),
    green: light(ambient.green, sun?.color.green ?? 0, color?.green ?? 0, tint?.green ?? 0),
    blue: light(ambient.blue, sun?.color.blue ?? 0, color?.blue ?? 0, tint?.blue ?? 0),
    alpha: tint?.alpha ?? CHANNEL_MAX,
  };
}
