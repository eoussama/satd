import type { IClump } from "@satd/models";

import type { IPreviewSource } from "../../src/types/source.type.ts";



/**
 * @description
 * What is written of a collision model built for a test
 */
export interface ICollisionValues {

  /**
   * @description
   * The center of its sphere. The origin if not given.
   */
  readonly center?: readonly [number, number, number];

  /**
   * @description
   * The radius of its sphere
   */
  readonly radius: number;

  /**
   * @description
   * The least corner of its box. The origin if not given.
   */
  readonly min?: readonly [number, number, number];

  /**
   * @description
   * The greatest corner of its box. The origin if not given.
   */
  readonly max?: readonly [number, number, number];

  /**
   * @description
   * The four characters it starts with. Those of the form the game's own files have if not given.
   */
  readonly tag?: string;
}

/**
 * @description
 * Build what was read for a model: its clump, with no texture, no bounds and nothing of a vehicle or of a skin,
 * unless told otherwise
 *
 * @param clump - The model file, read
 * @param values - What else was read
 * @returns The source
 */
export function buildSource(clump: IClump, values: Partial<IPreviewSource> = {}): IPreviewSource {
  return { clump, dictionaries: [], bounds: null, handling: null, animation: null, palette: [], paint: null, ...values };
}

/**
 * @description
 * Build the bytes of a collision model: its tag, its length, its name and its number, then its box and its sphere
 *
 * @param values - What is written of it
 * @returns The 72 bytes a reader takes of a collision model
 */
export function buildCollisionBytes(values: ICollisionValues): Uint8Array {
  const { center = [0, 0, 0], radius, min = [0, 0, 0], max = [0, 0, 0], tag = "COL3" } = values;
  const bytes = new Uint8Array(72);
  const view = new DataView(bytes.buffer);

  bytes.set([...tag].map(letter => letter.charCodeAt(0)));
  view.setUint32(4, 64, true);
  bytes.set([..."test"].map(letter => letter.charCodeAt(0)), 8);
  [...min, ...max, ...center, radius].forEach((value, index) => view.setFloat32(32 + index * 4, value, true));

  return bytes;
}
