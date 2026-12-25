import type { TNullable } from "@eoussama/core";
import type { IColorChannels, IVector3 } from "@satd/model";

import type { IGameState, ILightColor, ILights, IPreviewSubject, ISceneMaterial } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EGeometryFlag, EModelKind, EVehicleKind } from "@satd/models";
import { CHANNEL_MAX } from "@satd/raster";

import { BOAT_GROUND_LIGHT, CLIENT_LIGHT, DAY_GROUND_LIGHT, HIGHLIGHT_DIRECTION, HIGHLIGHT_LIGHT, LEAST_LIGHT, NIGHT_GROUND_LIGHT, SKIN_GROUND_LIGHT, SUN_DIRECTION, SUN_LEVEL } from "../consts/index.ts";
import { EPreviewKind } from "../enums/index.ts";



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
 * Find how far a surface is turned to a direction: 1 when it faces it, and 0 when it faces away or has no normal
 *
 * @param normal - The normal of the surface, or null when it has none
 * @param direction - The direction
 * @returns The cosine of the angle between the two, but no less than 0
 */
function toFacing(normal: TNullable<IVector3>, direction: IVector3): number {
  return isNil(normal) ? 0 : Math.max(0, normal.x * direction.x + normal.y * direction.y + normal.z * direction.z);
}

/**
 * @description
 * Work out the color of a vertex, the way Direct3D lights one with the material the engine hands it.
 * A geometry that is lit gives back its material's share of the ambient light, which is not held to 1 before
 * the end, and of the sun on the side turned to it. The color of the vertex adds to that, and the color
 * of a material that tints its geometry multiplies all of it. A geometry that is not lit shows its vertex colors
 * as they are, times that color, and is black when it has none. Each channel is held to all of it at the end.
 * A material with a highlight is lit by one more light, whose ambient part adds to what the material gives back of all
 * the ambient light. On a geometry with vertex colors that a material tints, that part is given back by the color
 * of the vertex alone, since the engine then has Direct3D take the vertex color for the ambient color of the material.
 * See "Light" and "Highlights" in docs/models.md.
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
  const glow = isDefined(material.highlight) ? HIGHLIGHT_LIGHT : { ambient: 0, diffuse: 0 };
  const facing = isDefined(sun) ? toFacing(normal, sun.direction) : 0;
  const added = glow.diffuse * toFacing(normal, SUN_DIRECTION);
  const takesOwn = isDefined(tint) && isDefined(color);
  const light = (around: number, direct: number, own: number, paint: number): number => {
    const given = material.ambient * around * (takesOwn ? 1 : 1 + glow.ambient) + material.diffuse * (facing * direct + added);

    return toChannel(given * share(paint) + own / CHANNEL_MAX * (share(paint) + (takesOwn ? glow.ambient : 0)));
  };

  return {
    red: light(ambient.red, sun?.color.red ?? 0, color?.red ?? 0, tint?.red ?? 0),
    green: light(ambient.green, sun?.color.green ?? 0, color?.green ?? 0, tint?.green ?? 0),
    blue: light(ambient.blue, sun?.color.blue ?? 0, color?.blue ?? 0, tint?.blue ?? 0),
    alpha: tint?.alpha ?? CHANNEL_MAX,
  };
}

/**
 * @description
 * Work out how much of the highlight of its material a vertex has: the most where its normal points halfway between
 * the sun and the viewer, and less the further it is turned from there, the sooner the sharper the highlight is.
 * A vertex that faces away from the sun has none.
 * See "Highlights" in docs/models.md.
 *
 * @param material - The material the vertex is drawn with
 * @param normal - The normal of the vertex in the game's world, or null for a geometry without normals
 * @returns How much is added to the red, the green and the blue of what is drawn, from 0 to 255, which is not rounded
 */
export function shineVertex(material: ISceneMaterial, normal: TNullable<IVector3>): number {
  const { highlight } = material;
  const facing = toFacing(normal, HIGHLIGHT_DIRECTION);

  return isDefined(highlight) && facing > 0 && toFacing(normal, SUN_DIRECTION) > 0
    ? toChannel(highlight.strength * HIGHLIGHT_LIGHT.specular * facing ** highlight.power)
    : 0;
}

/**
 * @description
 * Work out how lit the game takes the place of a skin or of a vehicle to be, which scales the two lights it gives it
 * and the gloss of a vehicle. It goes by the ground the thing stood on last and by the ambient light of the world.
 * What was made for a preview has stood on none: a vehicle has a middling ground, darker by night,
 * and a boat and a skin have one of their own. The lamps of the game's world are left out: one would have to be
 * near the place a preview is rendered at, which is in the countryside of its map.
 * See "How lit a place is" in docs/models.md.
 *
 * @param subject - What the client draws
 * @param state - What the preview takes from the state of the game
 * @returns How lit the place is, where 1 is all of the light. A skin gets a little more than that.
 */
export function measureLight(subject: IPreviewSubject, state: IGameState): number {
  const { definition, kind } = subject;
  const { ambient, night } = state;
  const isBoat = definition?.kind === EModelKind.VEHICLE && definition.vehicleKind === EVehicleKind.BOAT;
  const vehicle = isBoat ? BOAT_GROUND_LIGHT : DAY_GROUND_LIGHT + (NIGHT_GROUND_LIGHT - DAY_GROUND_LIGHT) * night;
  const ground = kind === EPreviewKind.SKIN ? SKIN_GROUND_LIGHT : vehicle;

  return LEAST_LIGHT + (1 - LEAST_LIGHT) * (ground + (ambient.red + ambient.green + ambient.blue) / 3);
}

/**
 * @description
 * Work out the lights of the world while the client draws a preview. Its own white ambient light adds to the game's.
 * The game gives a skin and a vehicle an ambient light of their own and switches its sun on for them, both as far
 * as their place is lit. An object is drawn with the lights as the game left them: the ambient light of the world, and no sun.
 * See "Light" in docs/models.md.
 *
 * @param subject - What the client draws
 * @param state - What the preview takes from the state of the game
 * @returns The lights the model is drawn with
 */
export function toLights(subject: IPreviewSubject, state: IGameState): ILights {
  const isEntity = subject.kind !== EPreviewKind.OBJECT;
  const measure = isEntity ? measureLight(subject, state) : 1;
  const own = isEntity ? state.entityAmbient : state.ambient;
  const level = SUN_LEVEL * state.sun * measure;
  const add = (channel: keyof ILightColor): number => CLIENT_LIGHT[channel] + own[channel] * measure;

  return {
    ambient: { red: add("red"), green: add("green"), blue: add("blue") },
    sun: isEntity && state.sun > 0 ? { color: { red: level, green: level, blue: level }, direction: SUN_DIRECTION } : null,
  };
}
