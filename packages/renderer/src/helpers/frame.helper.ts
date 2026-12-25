import type { IFrame } from "../types/index.ts";

import { BATCH_FIELDS, FRAME_CAPACITY, FRAME_GROWTH, QUAD_BYTES } from "../consts/index.ts";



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
    batches: new Int32Array(FRAME_CAPACITY * BATCH_FIELDS),
    textures: [],
  };
}

/**
 * @description
 * Make room in the buffers of a frame for a number of quads, and for as many commands.
 * Nothing is made when the room is there already. What the buffers held is not kept: they are written over
 * each time a screen is painted.
 *
 * @param frame - The buffers
 * @param quads - How many quads they have to hold
 */
export function reserveQuads(frame: IFrame, quads: number): void {
  const capacity = growCapacity(frame.capacity, quads);

  if (capacity !== frame.capacity) {
    frame.capacity = capacity;
    frame.data = new ArrayBuffer(capacity * QUAD_BYTES);
    frame.floats = new Float32Array(frame.data);
    frame.bytes = new Uint8Array(frame.data);
    frame.marks = new Uint8Array(capacity);
  }
}

/**
 * @description
 * Make room in the buffers of a frame for a number of draw calls, keeping the ones it holds.
 * Nothing is made when the room is there already.
 *
 * @param frame - The buffers
 * @param batches - How many draw calls they have to hold
 */
export function reserveBatches(frame: IFrame, batches: number): void {
  const capacity = growCapacity(frame.batches.length / BATCH_FIELDS, batches);

  if (capacity * BATCH_FIELDS !== frame.batches.length) {
    const grown = new Int32Array(capacity * BATCH_FIELDS);

    grown.set(frame.batches);
    frame.batches = grown;
  }
}
