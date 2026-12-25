import type { IAnimationTrack } from "../../src/types/animation.type.ts";

import { describe, expect, it } from "vitest";

import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { findAnimation, listAnimations, readAnimation } from "../../src/helpers/animation.helper.ts";
import { buildAnimationFile } from "../builders/animation.builder.ts";



/**
 * @description
 * A file of three animations: one with a track of each packed kind, one with the two kinds of floats,
 * and one with no track at all
 */
const FILE = buildAnimationFile([
  {
    name: "Stand_One",
    tracks: [
      { bone: "root", kind: 4, boneId: 0, keys: [[0, 0, 0, 4096, 0, 1024, -512, 256], [2048, 0, 0, -4096, 90, 0, 0, 0]] },
      { bone: "arm", kind: 3, boneId: 22, keys: [[1024, -1024, 2048, 4095, 30]] },
    ],
  },
  { name: "float", tracks: [{ kind: 1, boneId: -1, keys: [[0.5, 0.25, -0.5, 1, 1.5]] }, { kind: 2, boneId: 3, keys: [[0, 0, 0, 1, 0.25, 7, 8, 9]] }] },
  { name: "nothing", tracks: [] },
]);

/**
 * @description
 * Read an animation of a file by its name
 *
 * @param bytes - The bytes of the file
 * @param name - The name of the animation
 * @returns Its tracks, or nothing when it could not be read
 */
function read(bytes: Uint8Array, name: string): ReadonlyArray<IAnimationTrack> | undefined {
  const [, entries] = listAnimations(bytes);
  const entry = findAnimation(entries ?? [], name);

  return entry === null ? undefined : readAnimation(bytes, entry)[1] ?? undefined;
}

describe("listAnimations", () => {
  it("should list the animations of a file with where their tracks are", () => {
    expect(listAnimations(FILE)).toEqual([null, [
      { name: "Stand_One", trackCount: 2, offset: 36 + 36 },
      { name: "float", trackCount: 2, offset: 72 + (36 + 32) + (36 + 10) + 36 },
      { name: "nothing", trackCount: 0, offset: 222 + (36 + 20) + (36 + 32) + 36 },
    ]]);
    expect(222 + (36 + 20) + (36 + 32) + 36).toBe(FILE.length);
  });

  it("should read the form before the last one, whose animations start with less", () => {
    const older = buildAnimationFile([{ name: "a", tracks: [{ keys: [[0, 0, 0, 4096, 6]] }] }, { name: "b", tracks: [] }], "ANP2");

    expect(listAnimations(older)[1]).toEqual([{ name: "a", trackCount: 1, offset: 64 }, { name: "b", trackCount: 0, offset: 64 + 46 + 28 }]);
    expect(read(older, "a")?.[0]?.keys[0]?.time).toBe(0.1);
  });

  it("should end a name at its first zero byte, whatever follows it", () => {
    const file = buildAnimationFile([{ name: [97, 98, 0, 120, 121], tracks: [] }]);

    expect(listAnimations(file)[1]?.[0]?.name).toBe("ab");
  });

  it("should refuse a file that is not one of animations, and one of the oldest form", () => {
    for (const bytes of [new Uint8Array(0), Uint8Array.from([65, 78, 80]), buildAnimationFile([], "ANPK"), buildAnimationFile([], "VER2")]) {
      expect(listAnimations(bytes)[0]?.code).toBe(EModelFileErrorCode.NOT_ANIMATIONS);
    }
  });

  it("should refuse a file cut short anywhere, and never throw", () => {
    for (let length = 4; length < FILE.length; length++) {
      expect(listAnimations(FILE.subarray(0, length))[0]?.code).toBe(EModelFileErrorCode.TRUNCATED);
    }
  });

  it("should say what is cut and where", () => {
    expect(listAnimations(FILE.subarray(0, 40))[0]?.message).toBe("The start of an animation takes 36 bytes, and 4 are there, at byte 36");
    expect(listAnimations(FILE.subarray(0, 80))[0]?.message).toBe("The start of a track takes 36 bytes, and 8 are there, at byte 72");
    expect(listAnimations(FILE.subarray(0, 110))[0]?.message).toBe("The run of keys of a track takes 32 bytes, and 2 are there, at byte 108");
  });

  it("should refuse a number of things below 0", () => {
    const files = [
      buildAnimationFile([], "ANP3", -1),
      buildAnimationFile([{ name: "a", tracks: [], count: -2 }]),
      buildAnimationFile([{ name: "a", tracks: [{ keys: [], count: -3 }] }]),
    ];

    expect(files.map(file => listAnimations(file)[0]?.message)).toEqual([
      "The number of animations is -1, at byte 32",
      "The number of tracks is -2, at byte 60",
      "The number of keys is -3, at byte 100",
    ]);
    expect(files.map(file => listAnimations(file)[0]?.code)).toEqual(files.map(() => EModelFileErrorCode.INVALID_COUNT));
  });
});

describe("findAnimation", () => {
  it("should find an animation without regard to the case of the letters a to z", () => {
    const [, entries] = listAnimations(FILE);

    expect(findAnimation(entries ?? [], "STAND_one")?.name).toBe("Stand_One");
    expect(findAnimation(entries ?? [], "stand")).toBeNull();
    expect(findAnimation([{ name: "\xE9", trackCount: 0, offset: 0 }], "\xC9")).toBeNull();
  });

  it("should take the first of two animations of one name", () => {
    expect(findAnimation([{ name: "a", trackCount: 1, offset: 0 }, { name: "A", trackCount: 2, offset: 0 }], "A")?.trackCount).toBe(1);
  });
});

describe("readAnimation", () => {
  it("should read packed keys: rotations in steps of 1/4096, moments in sixtieths of a second, positions in steps of 1/1024", () => {
    expect(read(FILE, "stand_one")).toEqual([
      {
        boneId: 0,
        keys: [
          { time: 0, rotation: { x: 0, y: 0, z: 0, w: 1 }, position: { x: 1, y: -0.5, z: 0.25 } },
          { time: 1.5, rotation: { x: 0.5, y: 0, z: 0, w: -1 }, position: { x: 0, y: 0, z: 0 } },
        ],
      },
      { boneId: 22, keys: [{ time: 0.5, rotation: { x: 0.25, y: -0.25, z: 0.5, w: 4095 / 4096 }, position: null }] },
    ]);
  });

  it("should read keys of floats as they are", () => {
    expect(read(FILE, "float")).toEqual([
      { boneId: -1, keys: [{ time: 1.5, rotation: { x: 0.5, y: 0.25, z: -0.5, w: 1 }, position: null }] },
      { boneId: 3, keys: [{ time: 0.25, rotation: { x: 0, y: 0, z: 0, w: 1 }, position: { x: 7, y: 8, z: 9 } }] },
    ]);
  });

  it("should give no track for an animation without one", () => {
    expect(read(FILE, "nothing")).toEqual([]);
  });

  it("should read no key of a track of a kind the game does not know, and go on right behind its start", () => {
    const file = buildAnimationFile([{ name: "a", tracks: [{ kind: 0, keys: [], count: 5 }, { kind: 9, keys: [] }, { boneId: 4, keys: [[0, 0, 0, 4096, 0]] }] }]);

    expect(read(file, "a")?.map(track => [track.boneId, track.keys.length])).toEqual([[0, 0], [0, 0], [4, 1]]);
  });

  it("should give an error for an animation the file does not hold", () => {
    expect(readAnimation(FILE, { name: "a", trackCount: 1, offset: FILE.length })[0]?.code).toBe(EModelFileErrorCode.TRUNCATED);
  });

  it("should read a file that lies inside other bytes", () => {
    const inside = new Uint8Array(FILE.length + 3);

    inside.set(FILE, 3);

    expect(read(inside.subarray(3), "float")).toEqual(read(FILE, "float"));
  });
});
