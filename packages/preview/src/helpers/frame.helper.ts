import type { TNullable } from "@eoussama/core";
import type { IClump, IMatrix } from "@satd/models";

import { isDefined } from "@eoussama/core";

import { multiplyMatrices } from "./matrix.helper.ts";



/**
 * @description
 * Give the key the game finds a frame of a model by: its name with the letters A to Z brought to small ones,
 * which is how the game's own lists of frames write them. The game looks for the frames of its lists without regard
 * to case. What marks a name inside, as the damaged version of a part is marked, it does compare with regard to case.
 * See "The name of a frame" in docs/models.md.
 *
 * @param name - The name of the frame
 * @returns The key of the name
 */
export function toFrameKey(name: string): string {
  return name.replace(/[A-Z]/g, letter => letter.toLowerCase());
}

/**
 * @description
 * Find the first frame of a name among the frames of a clump, the way the game looks for one
 *
 * @param clump - The clump
 * @param key - The key of the name
 * @returns The place of the frame among the frames, or -1 when the clump has none of that name
 */
export function findFrame(clump: IClump, key: string): number {
  return clump.frames.findIndex(frame => toFrameKey(frame.name) === key);
}

/**
 * @description
 * Give each frame of a tree its matrix in the space the tree stands in: its own matrix combined with its parent's,
 * and so on up. A frame with no parent stands by its own matrix alone, and so does one whose parent
 * does not come before it, which a reader of model files refuses.
 * See "Frames" in docs/models.md.
 *
 * @param matrices - Where each frame is in its parent, in the order of the frames
 * @param parents - The place of the parent of each frame among the frames, or null for a frame that has none
 * @returns Where each frame is in the space of the tree, in the same order
 */
export function toFrameMatrices(matrices: ReadonlyArray<IMatrix>, parents: ReadonlyArray<TNullable<number>>): ReadonlyArray<IMatrix> {
  const placed: Array<IMatrix> = [];

  matrices.forEach((matrix, index) => {
    const parent = parents[index];
    const above = isDefined(parent) && parent < index ? placed[parent] : undefined;

    placed.push(isDefined(above) ? multiplyMatrices(matrix, above) : matrix);
  });

  return placed;
}
