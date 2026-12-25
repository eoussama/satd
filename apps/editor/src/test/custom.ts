import type { ICustomEntry } from "../core/types/custom.type.ts";



/**
 * @description
 * Make a custom model as a project knows it, for a test
 *
 * @param model - Its number
 * @param base - The number of the model it is based on, an object of the map unless given
 * @returns The custom model, whose files are called after its number
 */
export function createCustom(model: number, base: number = 1500): ICustomEntry {
  return {
    model,
    base,
    shape: { name: `model${model}.dff`, size: 10, hash: `shape${model}` },
    textures: { name: `model${model}.txd`, size: 20, hash: `textures${model}` },
  };
}
