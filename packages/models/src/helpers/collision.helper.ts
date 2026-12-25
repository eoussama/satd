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
 * A collision model of a file: what form it is written in, and where it starts
 */
interface ICollisionPlace {

  /**
   * @description
   * The form it is written in
   */
  readonly format: TCollisionFormat;

  /**
   * @description
   * Where it starts in the file
   */
  readonly offset: number;
}

/**
 * @description
 * Walk through the collision models of a file, from each to the next by its length.
 * Like the game, it stops at the first thing that does not start with the tag of a collision model.
 *
 * @param bytes - The bytes of the file
 * @returns Where each collision model is, or an error if the file ends inside the bounds of one
 */
function listCollisionModels(bytes: Uint8Array): TResult<ModelFileError, ReadonlyArray<ICollisionPlace>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const places: Array<ICollisionPlace> = [];
  let offset = 0;

  while (bytes.length - offset > TAG_SIZE) {
    const format = Object.values(ECollisionFormat).find(tag => tag === readString(bytes, offset, offset + 4));

    if (isNil(format)) {
      break;
    }

    const length = TAG_SIZE + view.getUint32(offset + 4, true);
    const there = Math.min(length, bytes.length - offset);

    if (there < BOUNDS_END) {
      return [new ModelFileError(EModelFileErrorCode.TRUNCATED, `The bounds of a collision model take ${BOUNDS_END} bytes, and ${there} are there`, offset), null];
    }

    places.push({ format, offset });
    offset += length;
  }

  return [null, places];
}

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
  const [error, places] = listCollisionModels(bytes);

  if (error !== null) {
    return [error, null];
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  return [null, places.map(({ format, offset }) => {
    const layout = LAYOUTS[format];

    return {
      format,
      name: readString(bytes, offset + TAG_SIZE, offset + TAG_SIZE + NAME_SIZE),
      modelId: view.getUint16(offset + TAG_SIZE + NAME_SIZE, true),
      min: readVector(view, offset + layout.min),
      max: readVector(view, offset + layout.max),
      center: readVector(view, offset + layout.center),
      radius: view.getFloat32(offset + layout.radius, true),
    };
  })];
}

/**
 * @description
 * Cut a collision file down to what a preview reads of it: the 72 bytes each collision model starts with,
 * with the length of each made to end there. What comes back is a collision file like any other, which reads
 * the same bounds. The collision files of the game are some tens of megabytes, and what is left of them
 * is under one, so their bounds can be kept where the files cannot.
 * See "Collision bounds" in docs/models.md.
 *
 * @param bytes - The bytes of the file
 * @returns The bytes of the shorter file, or an error if the file ends inside the bounds of a collision model
 */
export function cutCollisionFile(bytes: Uint8Array): TResult<ModelFileError, Uint8Array> {
  const [error, places] = listCollisionModels(bytes);

  if (error !== null) {
    return [error, null];
  }

  const cut = new Uint8Array(places.length * BOUNDS_END);
  const view = new DataView(cut.buffer);

  places.forEach(({ offset }, index) => {
    cut.set(bytes.subarray(offset, offset + BOUNDS_END), index * BOUNDS_END);
    view.setUint32(index * BOUNDS_END + 4, BOUNDS_END - TAG_SIZE, true);
  });

  return [null, cut];
}
