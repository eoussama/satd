import type { TNullable } from "@eoussama/core";
import type { IMatrix } from "@satd/models";

import { isDefined } from "@eoussama/core";

import { multiplyMatrices } from "./matrix.helper.ts";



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
