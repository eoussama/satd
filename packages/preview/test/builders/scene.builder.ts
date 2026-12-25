import type { IColorChannels } from "@satd/model";

import type { ILights, ISceneMaterial } from "../../src/types/scene.type.ts";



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
  return { color: OPAQUE_WHITE, ambient: 1, diffuse: 1, texture: null, ...values };
}
