import type { IFrameInit } from "../builders/frame.builder.ts";

import { describe, expect, it } from "vitest";

import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { ModelFileError } from "../../src/errors/model-file.error.ts";
import { readFrames } from "../../src/helpers/frame.helper.ts";
import { join, toBytes } from "../builders/bytes.builder.ts";
import { buildChunk, buildExtension, buildStruct, NEWER_LIBRARY_ID, openChunk } from "../builders/chunk.builder.ts";
import { buildBones, buildFrame, buildFrameExtension, buildFrameList, buildFrameName } from "../builders/frame.builder.ts";



/**
 * @description
 * The matrix of a frame that sits on its parent without a turn
 */
const IDENTITY_MATRIX = {
  right: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: 1, z: 0 },
  at: { x: 0, y: 0, z: 1 },
  position: { x: 0, y: 0, z: 0 },
};

/**
 * @description
 * Read the frames of a frame list built from the given frames
 *
 * @param frames - What each frame is built from
 * @returns What the reader gives for the list
 */
function read(frames: ReadonlyArray<IFrameInit>): ReturnType<typeof readFrames> {
  const bytes = buildFrameList(frames);

  return readFrames(bytes, openChunk(bytes));
}

describe("readFrames", () => {
  it("should read the matrix, the parent and the name of each frame", () => {
    const [error, frames] = read([
      { name: "infernus" },
      { name: "chassis", parent: 0, matrix: [0, 1, 0, -1, 0, 0, 0, 0, 1, 0.5, -2.25, 8] },
      { name: "wheel_rf_dummy", parent: 1, matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0.75, 1.5, -0.25] },
    ]);

    expect(error).toBeNull();
    expect(frames).toEqual([
      { name: "infernus", matrix: IDENTITY_MATRIX, parent: null, boneId: null, bones: null },
      {
        name: "chassis",
        matrix: { right: { x: 0, y: 1, z: 0 }, up: { x: -1, y: 0, z: 0 }, at: { x: 0, y: 0, z: 1 }, position: { x: 0.5, y: -2.25, z: 8 } },
        parent: 0,
        boneId: null,
        bones: null,
      },
      { name: "wheel_rf_dummy", matrix: { ...IDENTITY_MATRIX, position: { x: 0.75, y: 1.5, z: -0.25 } }, parent: 1, boneId: null, bones: null },
    ]);
  });

  it("should read a clump of one frame", () => {
    expect(read([{}])).toEqual([null, [{ name: "", matrix: IDENTITY_MATRIX, parent: null, boneId: null, bones: null }]]);
  });

  it("should give a frame without a name an empty one", () => {
    const [, frames] = read([{ name: "root" }, { parent: 0 }, { parent: 0, name: "" }]);

    expect(frames?.map(frame => frame.name)).toEqual(["root", "", ""]);
  });

  it("should read a name with regard to case, as long as its addition", () => {
    const [, frames] = read([{ name: "Door_LF_dummy" }, { parent: 0, name: "a_name_longer_than_the_game_keeps" }]);

    expect(frames?.map(frame => frame.name)).toEqual(["Door_LF_dummy", "a_name_longer_than_the_game_keeps"]);
  });

  it("should end a name at a zero byte its addition holds", () => {
    const [, frames] = read([{ additions: [buildChunk(0x0253F2FE, [0x62, 0x6F, 0x6F, 0x74, 0, 0x78, 0x78])] }]);

    expect(frames?.[0]?.name).toBe("boot");
  });

  it("should take the last of two names an extension holds", () => {
    const [, frames] = read([{ name: "first", additions: [buildFrameName("second")] }]);

    expect(frames?.[0]?.name).toBe("second");
  });

  it("should read any negative parent as none", () => {
    const [, frames] = read([{ parent: -1 }, { parent: -2 }, { parent: -2147483648 }, { parent: 1 }]);

    expect(frames?.map(frame => frame.parent)).toEqual([null, null, null, 1]);
  });

  it("should read the bone number of each frame of a skin, and the list of bones on the frame that holds it", () => {
    const [error, frames] = read([
      { name: "male01" },
      { name: "Root", parent: 0, boneId: 0, bones: [[0, 0, 0], [1, 1, 2], [51, 2, 1], [2, 3, 3], [3, 4, 1]] },
      { name: "Pelvis", parent: 1, boneId: 1 },
      { name: "R Thigh", parent: 2, boneId: 51 },
    ]);

    expect(error).toBeNull();
    expect(frames?.map(frame => frame.boneId)).toEqual([null, 0, 1, 51]);
    expect(frames?.map(frame => frame.bones === null)).toEqual([true, false, true, true]);
    expect(frames?.[1]?.bones).toEqual([
      { id: 0, index: 0, flags: 0 },
      { id: 1, index: 1, flags: 2 },
      { id: 51, index: 2, flags: 1 },
      { id: 2, index: 3, flags: 3 },
      { id: 3, index: 4, flags: 1 },
    ]);
  });

  it("should read a bone number of -1, which is what a frame that is no bone has in the game", () => {
    expect(read([{ boneId: -1 }])[1]?.[0]?.boneId).toBe(-1);
  });

  it("should read a list of bones that says it holds none, or fewer, as no list", () => {
    const none = buildChunk(0x11E, join(toBytes(0x100, 4), toBytes(7, 4), toBytes(0, 4)));
    const fewer = buildChunk(0x11E, join(toBytes(0x100, 4), toBytes(8, 4), toBytes(-3, 4)));

    expect(read([{ additions: [none] }])[1]?.[0]).toMatchObject({ boneId: 7, bones: null });
    expect(read([{ additions: [fewer] }])[1]?.[0]).toMatchObject({ boneId: 8, bones: null });
  });

  it("should step over an addition it has no use for, whatever it holds", () => {
    const [error, frames] = read([{ name: "root", additions: [buildChunk(0x0253F2F8, [1, 2, 3, 4, 5]), buildChunk(0x7777)] }]);

    expect(error).toBeNull();
    expect(frames?.[0]?.name).toBe("root");
  });

  it("should skip what stands between two extensions", () => {
    const bytes = buildChunk(0x0E, join(
      buildStruct(join(toBytes(2, 4), buildFrame(), buildFrame({ parent: 0 }))),
      buildChunk(0x99, [1, 2, 3]),
      buildFrameExtension({ name: "a" }),
      buildChunk(0x99),
      buildFrameExtension({ name: "b" }),
    ));

    expect(readFrames(bytes, openChunk(bytes))[1]?.map(frame => frame.name)).toEqual(["a", "b"]);
  });

  it("should read as many frames as the struct says, and not look at what follows them", () => {
    const bytes = buildFrameList([{ name: "a" }, { name: "b", parent: 0 }, { name: "c", parent: 7 }], 2);

    expect(readFrames(bytes, openChunk(bytes))[1]?.map(frame => frame.name)).toEqual(["a", "b"]);
  });

  it("should read from bytes that are a view on a longer buffer", () => {
    const bytes = join([9, 9, 9], buildFrameList([{ name: "a", matrix: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }])).subarray(3);

    expect(readFrames(bytes, openChunk(bytes))[1]?.[0]?.matrix.position).toEqual({ x: 10, y: 11, z: 12 });
  });

  it("should refuse a frame whose parent does not come before it", () => {
    const [error, frames] = read([{ name: "a", parent: 1 }, { name: "b" }]);

    expect(error).toBeInstanceOf(ModelFileError);
    expect(error?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
    expect(error?.chunks).toEqual(["frame 0"]);
    expect(error?.offset).toBe(76);
    expect(error?.message).toBe("The frame names frame 1 as its parent, and a parent comes before its children, in frame 0, at byte 76");
    expect(frames).toBeNull();
  });

  it("should refuse a frame that names itself or a frame that is not there as its parent", () => {
    expect(read([{}, { parent: 1 }])[0]?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
    expect(read([{}, { parent: 0 }, { parent: 9 }])[0]?.chunks).toEqual(["frame 2"]);
    expect(read([{ parent: 0 }])[0]?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
  });

  it("should refuse a list of no frames, or of fewer", () => {
    for (const count of [0, -1]) {
      const bytes = buildFrameList([], count);
      const [error, frames] = readFrames(bytes, openChunk(bytes));

      expect(error?.code).toBe(EModelFileErrorCode.INVALID_COUNT);
      expect(error?.offset).toBe(24);
      expect(error?.message).toBe(`The frame list says it holds ${count} frames, and a clump has at least its own, at byte 24`);
      expect(frames).toBeNull();
    }
  });

  it("should return an error when the struct holds fewer frames than it says", () => {
    const bytes = buildFrameList([{}, { parent: 0 }], 3);
    const [error, frames] = readFrames(bytes, openChunk(bytes));

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.message).toBe("A list of 3 frames takes 172 bytes, and 116 are there, at byte 24");
    expect(frames).toBeNull();
  });

  it("should return an error for a number of frames no file could hold", () => {
    const bytes = buildFrameList([{}], 0x7FFFFFFF);

    expect(readFrames(bytes, openChunk(bytes))[0]?.code).toBe(EModelFileErrorCode.TRUNCATED);
  });

  it("should return an error when the struct is too short to hold a count, or is not there", () => {
    const short = buildChunk(0x0E, buildStruct([1, 0, 0]));
    const missing = buildChunk(0x0E, buildExtension());

    expect(readFrames(short, openChunk(short))[0]?.message).toBe("The struct of the frame list takes 4 bytes, and 3 are there, at byte 24");
    expect(readFrames(missing, openChunk(missing))[0]?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
  });

  it("should return an error when a frame has no extension, and say which", () => {
    const bytes = buildChunk(0x0E, join(buildStruct(join(toBytes(2, 4), buildFrame(), buildFrame({ parent: 0 }))), buildFrameExtension({ name: "a" })));
    const [error, frames] = readFrames(bytes, openChunk(bytes));

    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(error?.chunks).toEqual(["frame 1"]);
    expect(error?.message).toBe("There is no chunk of type 0x3, in frame 1, at byte 165");
    expect(frames).toBeNull();
  });

  it("should not look for an extension beyond the frame list", () => {
    const bytes = join(buildChunk(0x0E, buildStruct(join(toBytes(1, 4), buildFrame()))), buildFrameExtension({ name: "a" }));

    expect(readFrames(bytes, openChunk(bytes))[0]?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
  });

  it("should refuse an extension a RenderWare the game does not read wrote", () => {
    const bytes = buildChunk(0x0E, join(buildStruct(join(toBytes(1, 4), buildFrame())), buildChunk(0x03, [], NEWER_LIBRARY_ID)));
    const [error] = readFrames(bytes, openChunk(bytes));

    expect(error?.code).toBe(EModelFileErrorCode.UNSUPPORTED_VERSION);
    expect(error?.chunks).toEqual(["frame 0"]);
  });

  it("should refuse a bone written in a version the engine does not read", () => {
    const [error, frames] = read([{}, { parent: 0, additions: [buildBones(3, [], 0x101)] }]);

    expect(error?.code).toBe(EModelFileErrorCode.UNSUPPORTED_VERSION);
    expect(error?.chunks).toEqual(["frame 1"]);
    expect(error?.reason).toBe("The bone of a frame is written in version 0x101, and the engine reads only 0x100");
    expect(frames).toBeNull();
  });

  it("should return an error when a bone is shorter than its header", () => {
    const [error] = read([{ additions: [buildChunk(0x11E, join(toBytes(0x100, 4), toBytes(3, 4)))] }]);

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.reason).toBe("The bone of a frame takes 12 bytes, and 8 are there");
    expect(error?.chunks).toEqual(["frame 0"]);
  });

  it("should return an error when a list holds fewer bones than it says", () => {
    const list = buildChunk(0x11E, join(toBytes(0x100, 4), toBytes(0, 4), toBytes(3, 4), toBytes(0, 4), toBytes(36, 4), new Uint8Array(24)));
    const [error] = read([{ additions: [list] }]);

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.reason).toBe("A list of 3 bones takes 56 bytes, and 44 are there");
  });

  it("should return an error when an addition does not fit in its extension", () => {
    const bytes = buildChunk(0x0E, join(buildStruct(join(toBytes(1, 4), buildFrame())), buildChunk(0x03, buildFrameName("chassis").subarray(0, 15))));
    const [error] = readFrames(bytes, openChunk(bytes));

    expect(error?.code).toBe(EModelFileErrorCode.OVERRUN);
    expect(error?.chunks).toEqual(["frame 0"]);
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = buildFrameList([{ name: "a", boneId: 0, bones: [[0, 0, 1]] }]);
    const copy = bytes.slice();

    readFrames(bytes, openChunk(bytes));

    expect(bytes).toEqual(copy);
  });
});
