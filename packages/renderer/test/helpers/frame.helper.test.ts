import { describe, expect, it } from "vitest";

import { BATCH_FIELDS, FRAME_CAPACITY, QUAD_BYTES } from "../../src/consts/index.ts";
import { createFrame, growCapacity, reserveBatches, reserveQuads } from "../../src/helpers/frame.helper.ts";



describe("growCapacity", () => {
  it("should keep the room a buffer has when it is enough", () => {
    expect(growCapacity(1024, 0)).toBe(1024);
    expect(growCapacity(1024, 1)).toBe(1024);
    expect(growCapacity(1024, 1024)).toBe(1024);
  });

  it("should double the room when one more is needed", () => {
    expect(growCapacity(1024, 1025)).toBe(2048);
  });

  it("should double it as many times as it takes", () => {
    expect(growCapacity(1024, 4097)).toBe(8192);
    expect(growCapacity(1024, 400_000)).toBe(524_288);
    expect(growCapacity(1, 3)).toBe(4);
  });

  it("should replace a buffer only a few times while a list grows one command at a time", () => {
    const sizes = new Set<number>();
    let capacity = FRAME_CAPACITY;

    for (let needed = 1; needed <= 100_000; needed++) {
      capacity = growCapacity(capacity, needed);
      sizes.add(capacity);
    }

    expect([...sizes]).toEqual([1024, 2048, 4096, 8192, 16_384, 32_768, 65_536, 131_072]);
  });
});

describe("createFrame", () => {
  it("should make room for a small list, 72 bytes a quad", () => {
    const frame = createFrame();

    expect(frame.capacity).toBe(1024);
    expect(frame.data.byteLength).toBe(1024 * QUAD_BYTES);
    expect(frame.marks).toHaveLength(1024);
    expect(frame.batches).toHaveLength(1024 * BATCH_FIELDS);
    expect(frame.textures).toEqual([]);
  });

  it("should read the same bytes as floats and as bytes", () => {
    const frame = createFrame();

    expect(frame.floats.buffer).toBe(frame.data);
    expect(frame.bytes.buffer).toBe(frame.data);

    frame.floats[0] = 1;

    expect([...frame.bytes.subarray(0, 4)]).toEqual([...new Uint8Array(new Float32Array([1]).buffer)]);
  });

  it("should make buffers of its own each time", () => {
    expect(createFrame().data).not.toBe(createFrame().data);
  });
});

describe("reserveQuads", () => {
  it("should make nothing when the room is there", () => {
    const frame = createFrame();
    const { data, floats, bytes, marks } = frame;

    reserveQuads(frame, 0);
    reserveQuads(frame, 1024);

    expect(frame.capacity).toBe(1024);
    expect(frame.data).toBe(data);
    expect(frame.floats).toBe(floats);
    expect(frame.bytes).toBe(bytes);
    expect(frame.marks).toBe(marks);
  });

  it("should replace the buffers by larger ones when a list is longer than they hold", () => {
    const frame = createFrame();
    const { data } = frame;

    reserveQuads(frame, 5000);

    expect(frame.capacity).toBe(8192);
    expect(frame.data).not.toBe(data);
    expect(frame.data.byteLength).toBe(8192 * QUAD_BYTES);
    expect(frame.floats.buffer).toBe(frame.data);
    expect(frame.bytes.buffer).toBe(frame.data);
    expect(frame.marks).toHaveLength(8192);
  });

  it("should keep the larger buffers for a shorter list", () => {
    const frame = createFrame();

    reserveQuads(frame, 5000);

    const { data } = frame;

    reserveQuads(frame, 10);

    expect(frame.capacity).toBe(8192);
    expect(frame.data).toBe(data);
  });

  it("should leave the draw calls and their textures alone", () => {
    const frame = createFrame();
    const { batches, textures } = frame;

    reserveQuads(frame, 5000);

    expect(frame.batches).toBe(batches);
    expect(frame.textures).toBe(textures);
  });
});

describe("reserveBatches", () => {
  it("should make nothing when the room is there", () => {
    const frame = createFrame();
    const { batches } = frame;

    reserveBatches(frame, 1024);

    expect(frame.batches).toBe(batches);
  });

  it("should make room for more draw calls, and keep the ones it holds", () => {
    const frame = createFrame();

    frame.batches.set([7, 8, 9], 3);
    reserveBatches(frame, 1025);

    expect(frame.batches).toHaveLength(2048 * BATCH_FIELDS);
    expect([...frame.batches.subarray(0, 6)]).toEqual([0, 0, 0, 7, 8, 9]);
  });

  it("should leave the quads alone", () => {
    const frame = createFrame();
    const { data } = frame;

    reserveBatches(frame, 5000);

    expect(frame.data).toBe(data);
    expect(frame.capacity).toBe(1024);
  });
});
