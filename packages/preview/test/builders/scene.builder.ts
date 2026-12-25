import type { IColorChannels } from "@satd/model";
import type { IGeometry, IMatrix } from "@satd/models";

import type { ILights, IScene, ISceneMaterial, IScenePart } from "../../src/types/scene.type.ts";

import { moveTo } from "./matrix.builder.ts";



/**
 * @description
 * The client's own light alone: white from everywhere, and no sun
 */
export const CLIENT_LIGHT: ILights = { ambient: { red: 1, green: 1, blue: 1 }, sun: null };

/**
 * @description
 * Opaque white, the color of a material that tints nothing
 */
export const OPAQUE_WHITE: IColorChannels = { red: 255, green: 255, blue: 255, alpha: 255 };

/**
 * @description
 * Build a material as a mesh is drawn with it: white, with no texture, giving back all of the ambient light
 * and all of a directional one, unless told otherwise
 *
 * @param values - What differs from that
 * @returns The material
 */
export function buildSceneMaterial(values: Partial<ISceneMaterial> = {}): ISceneMaterial {
  return { color: OPAQUE_WHITE, ambient: 1, diffuse: 1, texture: null, highlight: null, reflection: null, ...values };
}

/**
 * @description
 * Where a thing stands 256 units in front of the camera of a preview, on its axis. A unit is one pixel there:
 * a point at x and z of the thing lands in the column 128 - x and in the row 128 - z.
 */
export const AHEAD: IMatrix = moveTo(0, -256, 50);

/**
 * @description
 * Build an atomic as it is drawn, 256 units in front of the camera unless told otherwise
 *
 * @param geometry - Its geometry
 * @param materials - What each material of the geometry is drawn with. One white material if not given.
 * @param matrix - Where it stands in the world
 * @returns The atomic
 */
export function buildPart(geometry: IGeometry, materials: ReadonlyArray<ISceneMaterial> = [buildSceneMaterial()], matrix: IMatrix = AHEAD): IScenePart {
  return { geometry, positions: geometry.positions, normals: geometry.normals, matrix, materials };
}

/**
 * @description
 * Build what is drawn for a preview: lit by the client's light alone, with no face culled and an alpha threshold of 0,
 * unless told otherwise
 *
 * @param parts - The atomics, in the order they are drawn
 * @param values - What differs from that
 * @returns The scene
 */
export function buildScene(parts: ReadonlyArray<IScenePart>, values: Partial<Omit<IScene, "parts">> = {}): IScene {
  return { parts, lights: CLIENT_LIGHT, alphaReference: 0, cullsBackFaces: false, issues: [], ...values };
}
