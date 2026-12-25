import type { IBatch, IFrame, IFrameWriter, ITexture } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { FRAME_CAPACITY, FRAME_GROWTH, QUAD_BYTES, TEXTURE_UNITS } from "../consts/index.ts";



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
 * Create the buffers a display list is written into
 *
 * @param quads - How many quads they are to have room for, which is enough for a small list if not given
 * @returns The buffers
 */
export function createFrame(quads: number = FRAME_CAPACITY): IFrame {
  const capacity = Math.max(quads, 1);
  const data = new ArrayBuffer(capacity * QUAD_BYTES);

  return {
    capacity,
    data,
    floats: new Float32Array(data),
    bytes: new Uint8Array(data),
    batches: [],
  };
}

/**
 * @description
 * Make room in the buffers of a frame for a number of quads.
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

    bytes.set(frame.bytes);

    frame.capacity = capacity;
    frame.data = data;
    frame.floats = new Float32Array(data);
    frame.bytes = bytes;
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

/**
 * @description
 * Start writing the buffers of a frame over, from the first quad
 *
 * @param frame - The buffers
 * @returns How far they are written, which is not at all
 */
export function openWriter(frame: IFrame): IFrameWriter {
  return { frame, quads: 0, batches: 0, batch: openBatch(frame, 0, 0), left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
}

/**
 * @description
 * Close the draw call that is being gathered, if it holds any quad, and start the next one
 *
 * @param writer - The buffers, and how far they are written
 */
export function closeBatch(writer: IFrameWriter): void {
  if (writer.quads > writer.batch.first) {
    writer.batch.count = writer.quads - writer.batch.first;
    writer.batches++;
  }

  writer.batch = openBatch(writer.frame, writer.batches, writer.quads);
}

/**
 * @description
 * Find the texture unit the next quad reads a texture from, in the draw call that is being gathered.
 * A texture the draw call reads already keeps its unit. A new one takes the next unit,
 * and when none is left the draw call is closed and the texture is the first of the next one.
 * Quads are never moved to save a draw call: the order of the list is the order the game paints in.
 *
 * @param writer - The buffers, and how far they are written
 * @param texture - The texture
 * @returns The number of the unit
 */
export function takeUnit(writer: IFrameWriter, texture: ITexture): number {
  const unit = writer.batch.textures.indexOf(texture);

  if (unit !== -1) {
    return unit;
  }

  if (writer.batch.textures.length === TEXTURE_UNITS) {
    closeBatch(writer);
  }

  return writer.batch.textures.push(texture) - 1;
}
