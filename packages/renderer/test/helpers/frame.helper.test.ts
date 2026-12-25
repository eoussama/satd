import { describe, expect, it } from "vitest";

import { FRAME_CAPACITY, QUAD_BYTES } from "../../src/consts/index.ts";
import { closeBatch, createFrame, growCapacity, openBatch, openWriter, reserveQuads, takeUnit } from "../../src/helpers/frame.helper.ts";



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
    expect(frame.batches).toEqual([]);
  });

  it("should make room for as many quads as it is asked to, and for one at least", () => {
    expect(createFrame(20).data.byteLength).toBe(20 * QUAD_BYTES);
    expect(createFrame(0).capacity).toBe(1);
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
    const { data, floats, bytes } = frame;

    reserveQuads(frame, 0);
    reserveQuads(frame, 1024);

    expect(frame.capacity).toBe(1024);
    expect(frame.data).toBe(data);
    expect(frame.floats).toBe(floats);
    expect(frame.bytes).toBe(bytes);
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
  });

  it("should hand what the buffers held on to the larger ones, so that room can be made while a list is written", () => {
    const frame = createFrame();

    frame.floats[3] = 1.5;
    frame.bytes[FRAME_CAPACITY * QUAD_BYTES - 1] = 200;

    reserveQuads(frame, FRAME_CAPACITY + 1);

    expect(frame.capacity).toBe(FRAME_CAPACITY * 2);
    expect(frame.floats[3]).toBe(1.5);
    expect(frame.bytes[FRAME_CAPACITY * QUAD_BYTES - 1]).toBe(200);
    expect(frame.bytes[FRAME_CAPACITY * QUAD_BYTES]).toBe(0);
  });

  it("should keep the larger buffers for a shorter list", () => {
    const frame = createFrame();

    reserveQuads(frame, 5000);

    const { data } = frame;

    reserveQuads(frame, 10);

    expect(frame.capacity).toBe(8192);
    expect(frame.data).toBe(data);
  });

  it("should leave the draw calls alone", () => {
    const frame = createFrame();
    const batch = openBatch(frame, 0, 0);

    reserveQuads(frame, 5000);

    expect(frame.batches).toEqual([batch]);
  });
});

describe("openBatch", () => {
  it("should make a draw call that draws no quad yet and reads no texture, from the quad it is given", () => {
    const frame = createFrame();

    expect(openBatch(frame, 0, 7)).toEqual({ first: 7, count: 0, textures: [] });
    expect(frame.batches).toHaveLength(1);
  });

  it("should make the next draw call after the ones that are kept", () => {
    const frame = createFrame();
    const first = openBatch(frame, 0, 0);
    const second = openBatch(frame, 1, 12);

    expect(second).not.toBe(first);
    expect(frame.batches).toEqual([first, second]);
  });

  it("should take the draw call an earlier frame left at a place again, and start it over", () => {
    const frame = createFrame();
    const batch = openBatch(frame, 0, 0);
    const { textures } = batch;

    batch.count = 40;
    textures.push({ handle: {}, width: 1, height: 1, isAlphaMap: false, hasAlpha: true });

    expect(openBatch(frame, 0, 3)).toBe(batch);
    expect(batch).toEqual({ first: 3, count: 0, textures: [] });
    expect(batch.textures).toBe(textures);
    expect(frame.batches).toHaveLength(1);
  });
});

describe("a writer", () => {
  const textures = Array.from({ length: 9 }, () => ({ handle: {}, width: 1, height: 1, isAlphaMap: false, hasAlpha: true }));

  it("should start over from the first quad, with nothing written", () => {
    expect(openWriter(createFrame())).toMatchObject({ quads: 0, batches: 0, batch: { first: 0, count: 0, textures: [] }, left: Infinity, right: -Infinity });
  });

  it("should give each texture a unit of its own, and a texture that has one the same", () => {
    const writer = openWriter(createFrame());

    expect([0, 1, 0, 2, 1].map(index => takeUnit(writer, textures[index]!))).toEqual([0, 1, 0, 2, 1]);
  });

  it("should close the draw call for the texture there is no unit left for", () => {
    const writer = openWriter(createFrame());

    textures.slice(0, 8).forEach((texture) => {
      takeUnit(writer, texture);
      writer.quads++;
    });

    expect(takeUnit(writer, textures[8]!)).toBe(0);
    expect(writer.batches).toBe(1);
    expect(writer.frame.batches[0]).toEqual({ first: 0, count: 8, textures: textures.slice(0, 8) });
    expect(writer.batch).toEqual({ first: 8, count: 0, textures: [textures[8]] });
  });

  it("should not count a draw call no quad was written for", () => {
    const writer = openWriter(createFrame());

    closeBatch(writer);

    expect(writer.batches).toBe(0);
  });
});
