import type { IBatch, IFrame } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { FRAME_CAPACITY, FRAME_GROWTH, QUAD_BYTES } from "../consts/index.ts";



/**
 * @description
 * Find how much room a buffer is given when it has to hold more than it does.
 * It grows by a factor until it is large enough, so a list that gets longer one command at a time
 * replaces the buffer only now and then.
 *
 * @param capacity - How many items the buffer has room for, a whole number from 1 up
 * @param needed - How many items it has to hold
 * @returns The room to give it, which is what it has when that is enough
 */
export function growCapacity(capacity: number, needed: number): number {
  let grown = capacity;

  while (grown < needed) {
    grown *= FRAME_GROWTH;
  }

  return grown;
}

/**
 * @description
 * Create the buffers a display list is written into, with room for a small list
 *
 * @returns The buffers
 */
export function createFrame(): IFrame {
  const data = new ArrayBuffer(FRAME_CAPACITY * QUAD_BYTES);

  return {
    capacity: FRAME_CAPACITY,
    data,
    floats: new Float32Array(data),
    bytes: new Uint8Array(data),
    marks: new Uint8Array(FRAME_CAPACITY),
    batches: [],
  };
}

/**
 * @description
 * Make room in the buffers of a frame for a number of quads, and for as many commands.
 * Nothing is made when the room is there already. Buffers that are replaced by larger ones hand what they held
 * on to them, so room can be made while a list is being written.
 *
 * @param frame - The buffers
 * @param quads - How many quads they have to hold
 */
export function reserveQuads(frame: IFrame, quads: number): void {
  const capacity = growCapacity(frame.capacity, quads);

  if (capacity !== frame.capacity) {
    const data = new ArrayBuffer(capacity * QUAD_BYTES);
    const bytes = new Uint8Array(data);
    const marks = new Uint8Array(capacity);

    bytes.set(frame.bytes);
    marks.set(frame.marks);

    frame.capacity = capacity;
    frame.data = data;
    frame.floats = new Float32Array(data);
    frame.bytes = bytes;
    frame.marks = marks;
  }
}

/**
 * @description
 * Start a draw call of a frame over, from a quad and with no texture.
 * The draw call an earlier frame left at that place is taken again, and one is made only when none is there.
 *
 * @param frame - The buffers
 * @param index - The number of the draw call in the frame, which is at most one past the last that is kept
 * @param first - The first quad it draws
 * @returns The draw call, which draws no quad yet
 */
export function openBatch(frame: IFrame, index: number, first: number): IBatch {
  const kept = frame.batches[index];

  if (isNil(kept)) {
    const batch: IBatch = { first, count: 0, textures: [] };

    frame.batches.push(batch);

    return batch;
  }

  kept.first = first;
  kept.count = 0;
  kept.textures.length = 0;

  return kept;
}
