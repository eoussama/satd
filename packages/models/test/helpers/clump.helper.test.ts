import type { IClumpInit } from "../builders/clump.builder.ts";

import { describe, expect, it } from "vitest";

import { EAtomicPipeline } from "../../src/enums/atomic-pipeline.enum.ts";
import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { ModelFileError } from "../../src/errors/model-file.error.ts";
import { parseClump } from "../../src/helpers/clump.helper.ts";
import { join, toBytes, toText } from "../builders/bytes.builder.ts";
import { buildChunk, buildExtension, buildStruct, NEWER_LIBRARY_ID, OLDER_LIBRARY_ID } from "../builders/chunk.builder.ts";
import { buildAtomic, buildAtomicStruct, buildClump, buildGeometryList, buildLight } from "../builders/clump.builder.ts";
import { buildFrameList } from "../builders/frame.builder.ts";
import { buildGeometry, buildMeshes } from "../builders/geometry.builder.ts";



/**
 * @description
 * The chunk of a geometry of one triangle
 */
const TRIANGLE = buildGeometry({ positions: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], additions: [buildMeshes(0, [[0, [0, 1, 2]]])] });

/**
 * @description
 * The chunk of a geometry of two triangles in one strip
 */
const STRIP = buildGeometry({ positions: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]], additions: [buildMeshes(1, [[0, [0, 1, 2, 3]]])] });

/**
 * @description
 * A clump of three frames, two geometries and two atomics, as a small vehicle has them
 */
const CAR: IClumpInit = {
  frames: [{ name: "car" }, { name: "chassis", parent: 0 }, { name: "wheel", parent: 1 }],
  geometries: [TRIANGLE, STRIP],
  atomics: [buildAtomic({ frame: 1, geometry: 1 }), buildAtomic({ frame: 2, geometry: 0, flags: 4 })],
};

/**
 * @description
 * Read a clump built from what is given
 *
 * @param init - What the clump is built from
 * @returns What the reader gives for the file
 */
function read(init: IClumpInit = {}): ReturnType<typeof parseClump> {
  return parseClump(buildClump(init));
}

describe("parseClump", () => {
  it("should read the frames, the geometries and the atomics of a model", () => {
    const [error, clump] = read(CAR);

    expect(error).toBeNull();
    expect(clump?.frames.map(frame => [frame.name, frame.parent])).toEqual([["car", null], ["chassis", 0], ["wheel", 1]]);
    expect(clump?.geometries.map(geometry => [geometry.vertexCount, geometry.isStrip])).toEqual([[3, false], [4, true]]);
    expect(clump?.atomics).toEqual([
      { frame: 1, geometry: 1, flags: 5, pipeline: null },
      { frame: 2, geometry: 0, flags: 4, pipeline: null },
    ]);
    expect(clump?.collision).toBeNull();
    expect(clump?.customCollision).toBeNull();
  });

  it("should read the smallest clump: one frame and nothing on it", () => {
    expect(read()).toEqual([null, {
      frames: [{ name: "", matrix: { right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, at: { x: 0, y: 0, z: 1 }, position: { x: 0, y: 0, z: 0 } }, parent: null, boneId: null, bones: null }],
      geometries: [],
      atomics: [],
      collision: null,
      customCollision: null,
    }]);
  });

  it("should read the first clump of a file, skip what stands before it and not look at what follows it", () => {
    const first = buildClump({ frames: [{ name: "first" }] });
    const second = buildClump({ frames: [{ name: "second" }] });
    const bytes = join(buildChunk(0x2B, [1, 2, 3, 4, 5]), first, second, new Uint8Array(100), [1, 2, 3]);

    expect(parseClump(bytes)[1]?.frames[0]?.name).toBe("first");
    expect(parseClump(join(first, new Uint8Array(2047)))[1]?.frames[0]?.name).toBe("first");
  });

  it("should not look at the version of what it skips on the way to the clump", () => {
    expect(parseClump(join(buildChunk(0x2B, [1], NEWER_LIBRARY_ID), buildClump()))[0]).toBeNull();
  });

  it("should keep the atomics in the order of the file", () => {
    const [, clump] = read({ ...CAR, atomics: [buildAtomic({ frame: 2 }), buildAtomic({ frame: 0 }), buildAtomic({ frame: 1 })] });

    expect(clump?.atomics.map(atomic => atomic.frame)).toEqual([2, 0, 1]);
  });

  it("should read as many atomics as the struct says, and take a number below 0 for none", () => {
    expect(read({ ...CAR, atomicCount: 1 })[1]?.atomics).toEqual([{ frame: 1, geometry: 1, flags: 5, pipeline: null }]);
    expect(read({ ...CAR, atomicCount: 0 })[1]?.atomics).toEqual([]);
    expect(read({ ...CAR, atomicCount: -1 })[1]?.atomics).toEqual([]);
  });

  it("should read the struct of an atomic that is shorter than 16 bytes as if zeros followed it", () => {
    const short = buildChunk(0x14, join(buildStruct(buildAtomicStruct({ frame: 2, geometry: 1, flags: 5 }).subarray(0, 8)), buildExtension()));
    const empty = buildChunk(0x14, join(buildStruct(), buildExtension()));

    expect(read({ ...CAR, atomics: [short, empty] })[1]?.atomics).toEqual([
      { frame: 2, geometry: 1, flags: 0, pipeline: null },
      { frame: 0, geometry: 0, flags: 0, pipeline: null },
    ]);
  });

  it("should not read past the 16 bytes of the struct of an atomic that is longer", () => {
    const long = buildChunk(0x14, join(buildStruct(join(buildAtomicStruct({ frame: 1, flags: 4 }), [9, 9, 9, 9])), buildExtension()));

    expect(read({ ...CAR, atomics: [long] })[1]?.atomics).toEqual([{ frame: 1, geometry: 0, flags: 4, pipeline: null }]);
  });

  it("should read which of the game's ways of drawing an atomic asks for", () => {
    const [, clump] = read({
      ...CAR,
      atomics: [
        buildAtomic({ additions: [buildChunk(0x0253F2F3, toBytes(0x53F2009A, 4))] }),
        buildAtomic({ additions: [buildChunk(0x1F, toBytes(0x120, 4)), buildChunk(0x0253F2F3, toBytes(0x53F20098, 4)), buildChunk(0x120, toBytes(1, 4))] }),
        buildAtomic({ additions: [buildChunk(0x0253F2F3, toBytes(0x53F20098, 4)), buildChunk(0x0253F2F3, toBytes(0x53F2009C, 4))] }),
      ],
    });

    expect(clump?.atomics.map(atomic => atomic.pipeline)).toEqual([EAtomicPipeline.VEHICLE, EAtomicPipeline.BUILDING_DAY_NIGHT, EAtomicPipeline.BUILDING]);
  });

  it("should read the number of a way of drawing from as many bytes as its addition has, as the game does", () => {
    const [, clump] = read({
      ...CAR,
      atomics: [
        buildAtomic({ additions: [buildChunk(0x0253F2F3, [0x9C, 0x00])] }),
        buildAtomic({ additions: [buildChunk(0x0253F2F3)] }),
        buildAtomic({ additions: [buildChunk(0x0253F2F3, [0x9C, 0x00, 0xF2, 0x53, 7, 7])] }),
      ],
    });

    expect(clump?.atomics.map(atomic => atomic.pipeline)).toEqual([0x9C, 0, 0x53F2009C]);
  });

  it("should give each atomic a geometry of its own when the geometry list holds none", () => {
    for (const geometryCount of [0, -1]) {
      const [error, clump] = read({
        frames: [{ name: "root" }, { name: "a", parent: 0 }],
        geometries: [],
        geometryCount,
        atomics: [buildAtomic({ frame: 1, geometry: 7, ownGeometry: STRIP }), buildAtomic({ frame: 0, geometry: -3, ownGeometry: TRIANGLE })],
      });

      expect(error).toBeNull();
      expect(clump?.geometries.map(geometry => geometry.vertexCount)).toEqual([4, 3]);
      expect(clump?.atomics).toEqual([
        { frame: 1, geometry: 0, flags: 5, pipeline: null },
        { frame: 0, geometry: 1, flags: 5, pipeline: null },
      ]);
    }
  });

  it("should not look for a geometry in an atomic when the geometry list holds some", () => {
    const [error, clump] = read({ ...CAR, atomics: [buildAtomic({ geometry: 1, ownGeometry: TRIANGLE })] });

    expect(error).toBeNull();
    expect(clump?.geometries.length).toBe(2);
    expect(clump?.atomics[0]?.geometry).toBe(1);
  });

  it("should step over the lights of a clump", () => {
    const [error, clump] = read({ ...CAR, lights: 2, additions: [buildChunk(0x0253F2FA, toText("COL3"))] });

    expect(error).toBeNull();
    expect(clump?.atomics.length).toBe(2);
    expect(clump?.collision).toEqual(Uint8Array.from(toText("COL3")));
  });

  it("should give the collision model of a vehicle and that of a custom object as their bytes", () => {
    const [, vehicle] = read({ additions: [buildChunk(0x0253F2FA, [1, 2, 3, 4, 5])] });
    const [, custom] = read({ additions: [buildChunk(0x0253F2FF, [6, 7, 8])] });
    const [, both] = read({ additions: [buildChunk(0x0253F2FF, [6, 7, 8]), buildChunk(0x7777, [9]), buildChunk(0x0253F2FA, [1, 2, 3, 4, 5])] });

    expect([vehicle?.collision, vehicle?.customCollision]).toEqual([Uint8Array.from([1, 2, 3, 4, 5]), null]);
    expect([custom?.collision, custom?.customCollision]).toEqual([null, Uint8Array.from([6, 7, 8])]);
    expect([both?.collision, both?.customCollision]).toEqual([Uint8Array.from([1, 2, 3, 4, 5]), Uint8Array.from([6, 7, 8])]);
  });

  it("should take the last of two collision models of one kind, and an empty one as no bytes", () => {
    const [, clump] = read({ additions: [buildChunk(0x0253F2FA, [1]), buildChunk(0x0253F2FA, [2, 2]), buildChunk(0x0253F2FF)] });

    expect(clump?.collision).toEqual(Uint8Array.from([2, 2]));
    expect(clump?.customCollision).toEqual(new Uint8Array(0));
  });

  it("should skip what stands between the parts of a clump", () => {
    const bytes = buildChunk(0x10, join(
      buildChunk(0x99, [1]),
      buildStruct(join(toBytes(1, 4), toBytes(0, 4), toBytes(0, 4))),
      buildChunk(0x99),
      buildFrameList([{ name: "root" }]),
      buildChunk(0x99, [1, 2]),
      buildGeometryList([TRIANGLE]),
      buildChunk(0x99, [3]),
      buildAtomic(),
      buildChunk(0x99, [4]),
      buildExtension(buildChunk(0x0253F2FA, [5])),
    ));
    const [error, clump] = parseClump(bytes);

    expect(error).toBeNull();
    expect(clump?.atomics.length).toBe(1);
    expect(clump?.collision).toEqual(Uint8Array.from([5]));
  });

  it("should read from bytes that are a view on a longer buffer", () => {
    const bytes = join([9, 9, 9, 9, 9], buildClump(CAR)).subarray(5);

    expect(parseClump(bytes)).toEqual(read(CAR));
  });

  it("should give back nothing that shows the bytes it was read from", () => {
    const bytes = buildClump({ ...CAR, additions: [buildChunk(0x0253F2FA, [1, 2, 3]), buildChunk(0x0253F2FF, [4, 5])] });
    const [, clump] = parseClump(bytes);

    bytes.fill(0);

    expect(clump?.collision).toEqual(Uint8Array.from([1, 2, 3]));
    expect(clump?.customCollision).toEqual(Uint8Array.from([4, 5]));
    expect(clump?.geometries[0]?.positions[3]).toBe(1);
    expect(clump?.frames[1]?.name).toBe("chassis");
  });

  it("should return an error for a file that holds no clump", () => {
    for (const bytes of [new Uint8Array(0), new Uint8Array(5), buildChunk(0x16, [1, 2, 3, 4]), new Uint8Array(4096)]) {
      const [error, clump] = parseClump(bytes);

      expect(error).toBeInstanceOf(ModelFileError);
      expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
      expect(error?.message).toBe("There is no chunk of type 0x10, at byte 0");
      expect(error?.chunks).toEqual([]);
      expect(clump).toBeNull();
    }
  });

  it("should return an error for a file that is not made of chunks", () => {
    const [error, clump] = parseClump(Uint8Array.from(toText("objs\r\n400, landstal, landstal, 100, 0\r\nend\r\n")));

    expect(error?.code).toBe(EModelFileErrorCode.OVERRUN);
    expect(error?.offset).toBe(0);
    expect(clump).toBeNull();
  });

  it("should refuse a clump a RenderWare the game does not read wrote", () => {
    for (const libraryId of [OLDER_LIBRARY_ID, NEWER_LIBRARY_ID, 0x0800FFFF]) {
      const [error, clump] = read({ libraryId });

      expect(error?.code).toBe(EModelFileErrorCode.UNSUPPORTED_VERSION);
      expect(error?.offset).toBe(0);
      expect(clump).toBeNull();
    }

    expect(read({ libraryId: 0x0800FFFF })[0]?.message).toBe("A chunk was written by RenderWare 3.2.0.0, and the game reads only 3.4.0.0 to 3.6.0.3, at byte 0");
  });

  it("should return an error when the struct of the clump is shorter than its three counts, or is not there", () => {
    const short = buildChunk(0x10, join(buildStruct(toBytes(1, 4)), buildFrameList([{}]), buildGeometryList([]), buildExtension()));
    const missing = buildChunk(0x10, join(buildFrameList([{}]), buildGeometryList([]), buildExtension()));

    expect(parseClump(short)[0]?.message).toBe("The struct of the clump takes 12 bytes, and 4 are there, in the clump, at byte 24");
    expect(parseClump(missing)[0]?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(parseClump(missing)[0]?.chunks).toEqual(["the clump"]);
  });

  it("should return an error for a clump without a frame list, a geometry list or an extension", () => {
    const struct = buildStruct(new Uint8Array(12));
    const cases: ReadonlyArray<readonly [Uint8Array, string]> = [
      [buildChunk(0x10, join(struct, buildGeometryList([]), buildExtension())), "There is no chunk of type 0xe"],
      [buildChunk(0x10, join(struct, buildFrameList([{}]), buildExtension())), "There is no chunk of type 0x1a"],
      [buildChunk(0x10, join(struct, buildFrameList([{}]), buildGeometryList([]))), "There is no chunk of type 0x3"],
    ];

    for (const [bytes, reason] of cases) {
      const [error, clump] = parseClump(bytes);

      expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
      expect(error?.reason).toBe(reason);
      expect(error?.chunks).toEqual(["the clump"]);
      expect(clump).toBeNull();
    }
  });

  it("should not look for a part of a clump beyond the clump", () => {
    const bytes = join(buildChunk(0x10, join(buildStruct(new Uint8Array(12)), buildFrameList([{}]), buildGeometryList([]))), buildExtension());

    expect(parseClump(bytes)[0]?.reason).toBe("There is no chunk of type 0x3");
  });

  it("should say in which frame a problem is", () => {
    const [error, clump] = read({ frames: [{ name: "root" }, { name: "a", parent: 2 }, { name: "b", parent: 0 }] });

    expect(error?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
    expect(error?.chunks).toEqual(["the clump", "the frame list", "frame 1"]);
    expect(error?.message).toBe("The frame names frame 2 as its parent, and a parent comes before its children, in the clump, the frame list, frame 1, at byte 168");
    expect(clump).toBeNull();
  });

  it("should say in which geometry a problem is, down to its mesh", () => {
    const broken = buildGeometry({ positions: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], additions: [buildMeshes(0, [[0, [0, 1, 2]], [1, [2, 1, 0]]])] });
    const [error, clump] = read({ ...CAR, geometries: [TRIANGLE, broken] });

    expect(error?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
    expect(error?.chunks).toEqual(["the clump", "the geometry list", "geometry 1", "mesh 1"]);
    expect(error?.reason).toBe("The mesh names material 1, and its geometry has 1");
    expect(clump).toBeNull();
  });

  it("should return an error when the geometry list holds fewer geometries than it says, or has no struct to say it", () => {
    const [error] = read({ ...CAR, geometryCount: 3 });
    const noStruct = buildChunk(0x10, join(buildStruct(new Uint8Array(12)), buildFrameList([{}]), buildChunk(0x1A, buildStruct([1, 0])), buildExtension()));

    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(error?.chunks).toEqual(["the clump", "the geometry list", "geometry 2"]);
    expect(parseClump(noStruct)[0]?.message).toBe("The struct of the geometry list takes 4 bytes, and 2 are there, in the clump, the geometry list, at byte 156");
  });

  it("should return an error when the clump holds fewer atomics than it says, and say which is not there", () => {
    const [error, clump] = read({ ...CAR, atomicCount: 3 });

    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(error?.reason).toBe("There is no chunk of type 0x14");
    expect(error?.chunks).toEqual(["the clump", "atomic 2"]);
    expect(clump).toBeNull();
  });

  it("should refuse an atomic that names a frame or a geometry the clump does not have", () => {
    for (const init of [{ frame: 3 }, { frame: -1 }, { geometry: 2 }, { geometry: -1 }]) {
      const [error, clump] = read({ ...CAR, atomics: [buildAtomic(), buildAtomic(init)] });

      expect(error?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
      expect(error?.chunks).toEqual(["the clump", "atomic 1"]);
      expect(clump).toBeNull();
    }

    expect(read({ ...CAR, atomics: [buildAtomic({ frame: 3, geometry: 2 })] })[0]?.reason)
      .toBe("The atomic names frame 3 and geometry 2, and its clump has 3 frames and 2 geometries");
  });

  it("should refuse an atomic that names a frame the clump does not have when its geometry is its own", () => {
    const [error] = read({ atomics: [buildAtomic({ frame: 1, ownGeometry: TRIANGLE })] });

    expect(error?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
    expect(error?.reason).toBe("The atomic names frame 1 and geometry 0, and its clump has 1 frames and 1 geometries");
  });

  it("should return an error for an atomic without a struct or without an extension", () => {
    const noStruct = buildChunk(0x14, buildExtension());
    const noExtension = buildChunk(0x14, buildStruct(buildAtomicStruct()));

    expect(read({ ...CAR, atomics: [noStruct] })[0]?.reason).toBe("There is no chunk of type 0x1");
    expect(read({ ...CAR, atomics: [noExtension] })[0]?.reason).toBe("There is no chunk of type 0x3");
    expect(read({ ...CAR, atomics: [noExtension] })[0]?.chunks).toEqual(["the clump", "atomic 0"]);
  });

  it("should return an error for an atomic that has no geometry of its own where the geometry list holds none", () => {
    const [error, clump] = read({ atomics: [buildAtomic()] });

    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(error?.reason).toBe("There is no chunk of type 0xf");
    expect(error?.chunks).toEqual(["the clump", "atomic 0"]);
    expect(clump).toBeNull();
  });

  it("should hand on the error of an atomic's own geometry", () => {
    const [error] = read({ atomics: [buildAtomic({ ownGeometry: buildGeometry({ format: 0x01000022 }) })] });

    expect(error?.code).toBe(EModelFileErrorCode.UNSUPPORTED_GEOMETRY);
    expect(error?.chunks).toEqual(["the clump", "atomic 0"]);
  });

  it("should return an error when an addition does not fit in the extension of a clump or of an atomic", () => {
    const clump = buildChunk(0x10, join(buildStruct(new Uint8Array(12)), buildFrameList([{}]), buildGeometryList([]), buildChunk(0x03, buildChunk(0x0253F2FA, [1, 2, 3, 4]).subarray(0, 14))));
    const atomic = buildChunk(0x14, join(buildStruct(buildAtomicStruct()), buildChunk(0x03, buildChunk(0x0253F2F3, [1, 2, 3, 4]).subarray(0, 14))));

    expect(parseClump(clump)[0]?.code).toBe(EModelFileErrorCode.OVERRUN);
    expect(read({ ...CAR, atomics: [atomic] })[0]?.code).toBe(EModelFileErrorCode.OVERRUN);
  });

  it("should return an error for a clump that is cut short, wherever the cut is", () => {
    const bytes = buildClump({ ...CAR, lights: 1, additions: [buildChunk(0x0253F2FA, [1, 2, 3])] });

    for (let length = 0; length < bytes.length; length++) {
      const [error, clump] = parseClump(bytes.subarray(0, length));

      expect(error).toBeInstanceOf(ModelFileError);
      expect(clump).toBeNull();
    }

    expect(parseClump(bytes)[0]).toBeNull();
  });

  it("should never throw on bytes that are changed, whatever the change", () => {
    const bytes = buildClump({ ...CAR, lights: 1, additions: [buildChunk(0x0253F2FF, [1, 2, 3])] });

    for (let index = 0; index < bytes.length; index++) {
      for (const value of [0x00, 0x7F, 0xFF]) {
        const changed = bytes.slice();

        changed[index] = value;

        const [error, clump] = parseClump(changed);

        expect(error === null).toBe(clump !== null);
      }
    }
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = buildClump(CAR);
    const copy = bytes.slice();

    parseClump(bytes);

    expect(bytes).toEqual(copy);
  });

  it("should step over a light that stands where the extension of the clump is looked for", () => {
    const bytes = buildChunk(0x10, join(buildStruct(join(toBytes(0, 4), toBytes(1, 4), toBytes(0, 4))), buildFrameList([{}]), buildGeometryList([]), buildLight(), buildExtension(buildChunk(0x0253F2FF, [1]))));

    expect(parseClump(bytes)[1]?.customCollision).toEqual(Uint8Array.from([1]));
  });
});
