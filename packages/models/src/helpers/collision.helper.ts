import type { TResult } from "@eoussama/core";

import type { TCollisionFormat } from "../enums/index.ts";
import type { ICollisionBounds } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { ECollisionFormat, EModelFileErrorCode } from "../enums/index.ts";
import { ModelFileError } from "../errors/index.ts";
import { readString, readVector } from "./bytes.helper.ts";



/**
 * @description
 * How long what a collision model starts with is, in bytes: its tag, then the length of what follows the two
 */
const TAG_SIZE = 8;

/**
 * @description
 * How long the name of a collision model is, in bytes
 */
const NAME_SIZE = 22;

/**
 * @description
 * How many bytes of a collision model are read: its tag and its length, its name and its model number,
 * then its box and its sphere. What follows them, its spheres, boxes and triangles, is of no use to a preview.
 */
const BOUNDS_END = 72;

/**
 * @description
 * Where the four values of the bounds are from the start of a collision model, by the form it is written in.
 * The form of the earlier games keeps them in another order.
 */
const LAYOUTS: Readonly<Record<TCollisionFormat, { readonly min: number; readonly max: number; readonly center: number; readonly radius: number }>> = {
  [ECollisionFormat.COLL]: { radius: 32, center: 36, min: 48, max: 60 },
  [ECollisionFormat.COL2]: { min: 32, max: 44, center: 56, radius: 68 },
  [ECollisionFormat.COL3]: { min: 32, max: 44, center: 56, radius: 68 },
  [ECollisionFormat.COL4]: { min: 32, max: 44, center: 56, radius: 68 },
};

/**
 * @description
 * Read the bounds of the collision models a collision file holds, one after the other: for each its name,
 * the model number it carries, its box and its sphere. The rest of a collision model is stepped over by its length.
 * The bytes of the collision model a model file carries read the same way, as a file of one.
 * Like the game, it stops at the first thing that does not start with the tag of a collision model,
 * so a file that holds none gives none. A collision model whose length runs past the end of the file is read
 * all the same, as long as its bounds are there: files that say a few bytes more than they hold are common.
 *
 * @param bytes - The bytes of the file
 * @returns The bounds of each collision model in the order of the file, or an error if the file ends inside the bounds of one
 */
export function parseCollisionFile(bytes: Uint8Array): TResult<ModelFileError, ReadonlyArray<ICollisionBounds>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const models: Array<ICollisionBounds> = [];
  let position = 0;

  while (bytes.length - position > TAG_SIZE) {
    const format = Object.values(ECollisionFormat).find(tag => tag === readString(bytes, position, position + 4));

    if (isNil(format)) {
      break;
    }

    const length = TAG_SIZE + view.getUint32(position + 4, true);

    if (Math.min(length, bytes.length - position) < BOUNDS_END) {
      return [new ModelFileError(EModelFileErrorCode.TRUNCATED, `The bounds of a collision model take ${BOUNDS_END} bytes, and ${Math.min(length, bytes.length - position)} are there`, position), null];
    }

    const layout = LAYOUTS[format];

    models.push({
      format,
      name: readString(bytes, position + TAG_SIZE, position + TAG_SIZE + NAME_SIZE),
      modelId: view.getUint16(position + TAG_SIZE + NAME_SIZE, true),
      min: readVector(view, position + layout.min),
      max: readVector(view, position + layout.max),
      center: readVector(view, position + layout.center),
      radius: view.getFloat32(position + layout.radius, true),
    });
    position += length;
  }

  return [null, models];
}
