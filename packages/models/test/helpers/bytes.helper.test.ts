import { describe, expect, it } from "vitest";

import { readFloats, readString, readVector } from "../../src/helpers/bytes.helper.ts";
import { join, toFloats, toText } from "../builders/bytes.builder.ts";



describe("readVector", () => {
  it("should read three little-endian floats, one for each axis", () => {
    const bytes = join(toFloats(1.5, -2.25, 1024));

    expect(readVector(new DataView(bytes.buffer), 0)).toEqual({ x: 1.5, y: -2.25, z: 1024 });
  });

  it("should read from the place it is given", () => {
    const bytes = join([7, 7, 7], toFloats(0, 0.5, -1), [7]);

    expect(readVector(new DataView(bytes.buffer), 3)).toEqual({ x: 0, y: 0.5, z: -1 });
  });

  it("should give each number as the float of 32 bits the file holds", () => {
    const bytes = join(toFloats(0.1, 2.7614, -0.35));

    expect(readVector(new DataView(bytes.buffer), 0)).toEqual({ x: Math.fround(0.1), y: Math.fround(2.7614), z: Math.fround(-0.35) });
  });
});

describe("readString", () => {
  it("should read the bytes of a run as characters", () => {
    expect(readString(Uint8Array.from(toText("chassis")), 0, 7)).toBe("chassis");
  });

  it("should end the text at the first zero byte, whatever follows it", () => {
    expect(readString(join(toText("wheel"), [0], toText("leftover")), 0, 14)).toBe("wheel");
    expect(readString(join([0], toText("leftover")), 0, 9)).toBe("");
  });

  it("should read no further than the end of the run", () => {
    expect(readString(Uint8Array.from(toText("bonnet_dummy")), 0, 6)).toBe("bonnet");
    expect(readString(Uint8Array.from(toText("bonnet_dummy")), 7, 12)).toBe("dummy");
    expect(readString(Uint8Array.from(toText("bonnet")), 3, 3)).toBe("");
  });

  it("should take each byte as one character, whatever its value", () => {
    expect(readString(Uint8Array.from([0xE9, 0x01, 0xFF, 0x41]), 0, 4)).toBe("\u00E9\u0001\u00FFA");
  });

  it("should read a run far longer than any name without failing", () => {
    const text = readString(new Uint8Array(300000).fill(0x61), 0, 300000);

    expect(text.length).toBe(300000);
    expect(text.startsWith("aaaa")).toBe(true);
  });
});

describe("readFloats", () => {
  it("should read a run of little-endian floats into an array", () => {
    const bytes = join(toFloats(1.5, -2.25, 1024, 0));

    expect(readFloats(new DataView(bytes.buffer), 0, 4)).toEqual(Float32Array.from([1.5, -2.25, 1024, 0]));
  });

  it("should read as many floats as it is asked for, from the place it is given", () => {
    const bytes = join([7], toFloats(1, 2, 3, 4), [7, 7]);

    expect(readFloats(new DataView(bytes.buffer), 5, 2)).toEqual(Float32Array.from([2, 3]));
    expect(readFloats(new DataView(bytes.buffer), 1, 0)).toEqual(new Float32Array(0));
  });

  it("should give an array of its own, which does not show the bytes it was read from", () => {
    const bytes = join(toFloats(0.5, 0.25));
    const floats = readFloats(new DataView(bytes.buffer), 0, 2);

    bytes.fill(0);

    expect(floats).toEqual(Float32Array.from([0.5, 0.25]));
  });
});
