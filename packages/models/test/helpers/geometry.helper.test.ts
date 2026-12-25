import type { IGeometryInit } from "../builders/geometry.builder.ts";

import { describe, expect, it } from "vitest";

import { EGeometryFlag } from "../../src/enums/geometry-flag.enum.ts";
import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { ModelFileError } from "../../src/errors/model-file.error.ts";
import { readGeometry } from "../../src/helpers/geometry.helper.ts";
import { join, toBytes, toFloats } from "../builders/bytes.builder.ts";
import { buildChunk, buildExtension, buildStruct, OLDEST_LIBRARY_ID, openChunk } from "../builders/chunk.builder.ts";
import { IDENTITY } from "../builders/frame.builder.ts";
import { buildGeometry, buildGeometryStruct, buildMeshes, buildNightColors } from "../builders/geometry.builder.ts";
import { buildMaterial, buildMaterialList } from "../builders/material.builder.ts";
import { buildSkin, toBoneMatrix } from "../builders/skin.builder.ts";



/**
 * @description
 * A square of four vertices in the plane of x and y
 */
const POSITIONS = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] as const;

/**
 * @description
 * A square of two triangles with two materials, whose meshes are triangle lists
 */
const SQUARE: IGeometryInit = {
  positions: POSITIONS,
  triangles: [[0, 1, 2, 0], [0, 2, 3, 1]],
  materials: buildMaterialList([buildMaterial({ ambient: 0.5 }), buildMaterial({ ambient: 0.25 })]),
  additions: [buildMeshes(0, [[0, [0, 1, 2]], [1, [0, 2, 3]]])],
};

/**
 * @description
 * Read a geometry built from what is given
 *
 * @param init - What the geometry is built from
 * @returns What the reader gives for the geometry
 */
function read(init: IGeometryInit): ReturnType<typeof readGeometry> {
  const bytes = buildGeometry(init);

  return readGeometry(bytes, openChunk(bytes));
}

describe("readGeometry", () => {
  it("should read the vertices, the materials and the meshes of a geometry", () => {
    const [error, geometry] = read({
      ...SQUARE,
      normals: [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]],
      colors: [[255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255], [9, 8, 7, 6]],
      textureCoordinates: [[[0, 0], [1, 0], [1, 1], [0, 1]]],
    });

    expect(error).toBeNull();
    expect(geometry).toMatchObject({
      flags: 0x3E,
      vertexCount: 4,
      positions: Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]),
      normals: Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
      colors: Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 9, 8, 7, 6]),
      nightColors: null,
      textureCoordinates: [Float32Array.from([0, 0, 1, 0, 1, 1, 0, 1])],
      isStrip: false,
      meshes: [{ material: 0, indices: Uint16Array.from([0, 1, 2]) }, { material: 1, indices: Uint16Array.from([0, 2, 3]) }],
      skin: null,
    });
    expect(geometry?.materials.map(material => material.ambient)).toEqual([0.5, 0.25]);
  });

  it("should read a geometry that has positions and nothing else for its vertices", () => {
    const [, geometry] = read(SQUARE);

    expect(geometry).toMatchObject({ flags: 0x22, normals: null, colors: null, nightColors: null, textureCoordinates: [], skin: null });
  });

  it("should read meshes that are triangle strips", () => {
    const [error, geometry] = read({ ...SQUARE, additions: [buildMeshes(1, [[1, [0, 1, 3, 2]]])] });

    expect(error).toBeNull();
    expect(geometry?.isStrip).toBe(true);
    expect(geometry?.meshes).toEqual([{ material: 1, indices: Uint16Array.from([0, 1, 3, 2]) }]);
  });

  it("should tell lists from strips by the low byte of the flags, and not look at the bits the engine has no use for", () => {
    for (const [flags, isStrip] of [[0x200, false], [0x201, true], [0xFFFFFE00, false], [0xFFFFFE01, true]] as const) {
      const [error, geometry] = read({ ...SQUARE, additions: [buildMeshes(flags, [[1, [0, 1, 3, 2]]])] });

      expect(error).toBeNull();
      expect(geometry?.isStrip).toBe(isStrip);
      expect(geometry?.meshes).toEqual([{ material: 1, indices: Uint16Array.from([0, 1, 3, 2]) }]);
    }
  });

  it("should keep the meshes in the order of their addition, whatever the order of the materials", () => {
    const [, geometry] = read({ ...SQUARE, additions: [buildMeshes(0, [[1, [0, 2, 3]], [0, [0, 1, 2]], [1, [3, 2, 1]]])] });

    expect(geometry?.meshes.map(mesh => mesh.material)).toEqual([1, 0, 1]);
  });

  it("should keep the indices of a mesh as they are, whether or not they make whole triangles", () => {
    const [, geometry] = read({ ...SQUARE, additions: [buildMeshes(0, [[0, [0, 1, 2, 3]], [1, []], [0, [2, 2, 2]]])] });

    expect(geometry?.meshes.map(mesh => Array.from(mesh.indices))).toEqual([[0, 1, 2, 3], [], [2, 2, 2]]);
  });

  it("should keep an index in 16 bits and drop the rest, as the engine does", () => {
    const [error, geometry] = read({ ...SQUARE, additions: [buildMeshes(0, [[0, [0x10000, 0x20001, 0xFFFF0002]]])] });

    expect(error).toBeNull();
    expect(geometry?.meshes[0]?.indices).toEqual(Uint16Array.from([0, 1, 2]));
  });

  it("should read as many meshes as the low 16 bits of their number say, as the engine does", () => {
    const [, geometry] = read({ ...SQUARE, additions: [buildMeshes(0, [[0, [0, 1, 2]], [1, [0, 2, 3]]], 0x10001)] });

    expect(geometry?.meshes).toEqual([{ material: 0, indices: Uint16Array.from([0, 1, 2]) }]);
  });

  it("should take the last of two additions that hold meshes", () => {
    const [, geometry] = read({ ...SQUARE, additions: [buildMeshes(0, [[0, [0, 1, 2]]]), buildMeshes(1, [[1, [3, 2, 1, 0]]])] });

    expect(geometry?.isStrip).toBe(true);
    expect(geometry?.meshes).toEqual([{ material: 1, indices: Uint16Array.from([3, 2, 1, 0]) }]);
  });

  it("should not look at the triangles of a geometry that has meshes", () => {
    const [error, geometry] = read({ ...SQUARE, triangles: [[9, 9, 9, 9], [0, 2, 3, 77]] });

    expect(error).toBeNull();
    expect(geometry?.meshes.length).toBe(2);
  });

  it("should make the meshes of a geometry that has none from its triangles, one for each material in the order of the list", () => {
    const [error, geometry] = read({
      positions: POSITIONS,
      triangles: [[0, 1, 2, 2], [0, 2, 3, 0], [3, 2, 1, 2], [1, 0, 3, 0]],
      materials: buildMaterialList([buildMaterial(), buildMaterial(), buildMaterial()]),
    });

    expect(error).toBeNull();
    expect(geometry?.isStrip).toBe(false);
    expect(geometry?.meshes).toEqual([
      { material: 0, indices: Uint16Array.from([0, 2, 3, 1, 0, 3]) },
      { material: 2, indices: Uint16Array.from([0, 1, 2, 3, 2, 1]) },
    ]);
  });

  it("should give a geometry with neither meshes nor triangles no meshes", () => {
    expect(read({ positions: POSITIONS })[1]?.meshes).toEqual([]);
  });

  it("should count the sets of texture coordinates by the bits 16 to 23 of the format when they are not 0", () => {
    const coordinates = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
    const [, two] = read({ ...SQUARE, format: 0x00020026, textureCoordinates: [coordinates, coordinates] });
    const [, one] = read({ ...SQUARE, format: 0x000100A2, textureCoordinates: [coordinates] });
    const [, three] = read({ ...SQUARE, format: 0x00030022, textureCoordinates: [coordinates, coordinates, coordinates] });

    expect([two?.textureCoordinates.length, two?.flags]).toEqual([2, 0xA2]);
    expect([one?.textureCoordinates.length, one?.flags]).toEqual([1, 0x26]);
    expect([three?.textureCoordinates.length, three?.flags]).toEqual([3, 0xA2]);
  });

  it("should count the sets by the flags of the format when those bits are 0", () => {
    const coordinates = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
    const [, two] = read({ ...SQUARE, format: 0xA2, textureCoordinates: [coordinates, coordinates] });
    const [, both] = read({ ...SQUARE, format: 0xA6, textureCoordinates: [coordinates, coordinates] });
    const [, one] = read({ ...SQUARE, format: 0x26, textureCoordinates: [coordinates] });
    const [, none] = read({ ...SQUARE, format: 0x22 });

    expect([two?.textureCoordinates.length, two?.flags]).toEqual([2, 0xA2]);
    expect([both?.textureCoordinates.length, both?.flags]).toEqual([2, 0xA2]);
    expect([one?.textureCoordinates.length, one?.flags]).toEqual([1, 0x26]);
    expect([none?.textureCoordinates.length, none?.flags]).toEqual([0, 0x22]);
  });

  it("should read each set of texture coordinates after the one before it", () => {
    const [, geometry] = read({ ...SQUARE, textureCoordinates: [[[0, 0], [1, 0], [1, 1], [0, 1]], [[0.5, 0.5], [0.25, 0.5], [0.25, 0.25], [0.5, 0.25]]] });

    expect(geometry?.textureCoordinates).toEqual([
      Float32Array.from([0, 0, 1, 0, 1, 1, 0, 1]),
      Float32Array.from([0.5, 0.5, 0.25, 0.5, 0.25, 0.25, 0.5, 0.25]),
    ]);
  });

  it("should keep the flags the engine keeps: the low byte of the format", () => {
    const [, geometry] = read({ ...SQUARE, format: 0x00000063 });

    expect(geometry?.flags).toBe(EGeometryFlag.TRI_STRIP | EGeometryFlag.POSITIONS | EGeometryFlag.LIGHT | EGeometryFlag.MODULATE);
  });

  it("should read neither colors, texture coordinates nor triangles for a geometry without vertices", () => {
    const [error, geometry] = read({ format: 0x0002002E, triangleCount: 5 });

    expect(error).toBeNull();
    expect(geometry).toMatchObject({
      flags: 0xAA,
      vertexCount: 0,
      positions: new Float32Array(0),
      colors: null,
      textureCoordinates: [new Float32Array(0), new Float32Array(0)],
      meshes: [],
    });
  });

  it("should read one morph target when the struct says it has none, and the first of several", () => {
    const second = join(toFloats(0, 0, 0, 1), toBytes(1, 4), toBytes(0, 4), toFloats(9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9));

    expect(read({ ...SQUARE, morphTargetCount: 0 })[1]?.positions).toEqual(Float32Array.from(POSITIONS.flat()));
    expect(read({ ...SQUARE, morphTargetCount: 2, tail: second })[1]?.positions).toEqual(Float32Array.from(POSITIONS.flat()));
  });

  it("should refuse a geometry that has vertices and holds no positions for them, whatever else it holds", () => {
    const refused: ReadonlyArray<IGeometryInit> = [
      { ...SQUARE, positions: [], vertexCount: 4 },
      { ...SQUARE, positions: [], vertexCount: 4, normals: [[0, 0, 1], [0, 1, 0], [1, 0, 0], [0, 0, -1]] },
      { vertexCount: 65535 },
    ];

    for (const init of refused) {
      const [error, geometry] = read(init);

      expect(error?.code).toBe(EModelFileErrorCode.UNSUPPORTED_GEOMETRY);
      expect(geometry).toBeNull();
    }

    expect(read({ ...SQUARE, positions: [], vertexCount: 4 })[0]?.message).toBe("The geometry has 4 vertices and holds no positions for them, at byte 72");
  });

  it("should read a geometry without vertices as one of no positions, whatever its morph target says follows", () => {
    expect(read({ hasPositions: 0 })[1]?.positions).toEqual(new Float32Array(0));
    expect(read({ hasPositions: 1, hasNormals: 1 })[1]).toMatchObject({ positions: new Float32Array(0), normals: new Float32Array(0) });
  });

  it("should go by what the morph target says follows, whatever the format says the geometry has", () => {
    const [, geometry] = read({ ...SQUARE, format: 0x32, normals: [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], hasNormals: 0 });

    expect(geometry?.flags).toBe(0x32);
    expect(geometry?.normals).toBeNull();
  });

  it("should take a geometry of 65,535 vertices", () => {
    const struct = join(buildGeometryStruct({ vertexCount: 65535, hasPositions: 1 }), new Uint8Array(65535 * 12));
    const bytes = buildChunk(0x0F, join(buildStruct(struct), buildMaterialList([]), buildExtension()));
    const [error, geometry] = readGeometry(bytes, openChunk(bytes));

    expect(error).toBeNull();
    expect(geometry?.vertexCount).toBe(65535);
    expect(geometry?.positions.length).toBe(196605);
  });

  it("should step over the surface values a geometry of RenderWare 3.4.0.0 keeps", () => {
    const [error, geometry] = read({ ...SQUARE, colors: [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]], libraryId: OLDEST_LIBRARY_ID, surfaceValues: [1, 0.5, 0.25] });

    expect(error).toBeNull();
    expect(geometry?.colors).toEqual(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]));
    expect(geometry?.positions).toEqual(Float32Array.from(POSITIONS.flat()));
  });

  it("should read the night colors of a geometry beside its own", () => {
    const [error, geometry] = read({
      ...SQUARE,
      colors: [[200, 200, 200, 255], [200, 200, 200, 255], [200, 200, 200, 255], [200, 200, 200, 255]],
      additions: [buildMeshes(0, [[0, [0, 1, 2]]]), buildNightColors([[20, 20, 40, 255], [20, 20, 40, 255], [30, 30, 60, 128], [1, 2, 3, 4]])],
    });

    expect(error).toBeNull();
    expect(geometry?.colors?.subarray(0, 4)).toEqual(Uint8Array.from([200, 200, 200, 255]));
    expect(geometry?.nightColors).toEqual(Uint8Array.from([20, 20, 40, 255, 20, 20, 40, 255, 30, 30, 60, 128, 1, 2, 3, 4]));
  });

  it("should read night colors that say nothing follows as none", () => {
    const [error, geometry] = read({ ...SQUARE, additions: [buildMeshes(0, [[0, [0, 1, 2]]]), buildChunk(0x0253F2F9, toBytes(0, 4))] });

    expect(error).toBeNull();
    expect(geometry?.nightColors).toBeNull();
  });

  it("should read the skin of a geometry, for as many vertices as the geometry has", () => {
    const skin = buildSkin({
      boneIndices: [[0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0]],
      weights: [[1, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0], [0.5, 0.5, 0, 0]],
      matrices: [toBoneMatrix(IDENTITY), toBoneMatrix(IDENTITY)],
    });
    const [error, geometry] = read({ ...SQUARE, additions: [skin, buildMeshes(0, [[0, [0, 1, 2]]])] });

    expect(error).toBeNull();
    expect(geometry?.skin?.boneCount).toBe(2);
    expect(geometry?.skin?.boneIndices).toEqual(Uint8Array.from([0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]));
    expect(geometry?.skin?.weights.subarray(12)).toEqual(Float32Array.from([0.5, 0.5, 0, 0]));
  });

  it("should step over the additions it has no use for, whatever they hold", () => {
    const [error, geometry] = read({ ...SQUARE, additions: [buildChunk(0x0253F2F8, [1, 2, 3]), buildMeshes(0, [[0, [0, 1, 2]]]), buildChunk(0x0253F2FD, toBytes(0, 4)), buildChunk(0x105)] });

    expect(error).toBeNull();
    expect(geometry?.meshes.length).toBe(1);
  });

  it("should skip what stands between the parts of a geometry", () => {
    const bytes = buildChunk(0x0F, join(
      buildChunk(0x99, [1]),
      buildStruct(buildGeometryStruct(SQUARE)),
      buildChunk(0x99),
      buildMaterialList([buildMaterial(), buildMaterial()]),
      buildChunk(0x99, [1, 2]),
      buildExtension(buildMeshes(0, [[1, [0, 1, 2]]])),
    ));

    expect(readGeometry(bytes, openChunk(bytes))[1]?.meshes).toEqual([{ material: 1, indices: Uint16Array.from([0, 1, 2]) }]);
  });

  it("should read floats that do not start on a boundary of 4 bytes", () => {
    const bytes = join([9], buildGeometry(SQUARE)).subarray(1);

    expect(readGeometry(bytes, openChunk(bytes))[1]?.positions).toEqual(Float32Array.from(POSITIONS.flat()));
  });

  it("should give arrays of their own, which do not show the bytes they were read from", () => {
    const bytes = buildGeometry({ ...SQUARE, colors: [[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]], additions: [buildMeshes(0, [[0, [0, 1, 2]]]), buildNightColors([[5, 6, 7, 8], [5, 6, 7, 8], [5, 6, 7, 8], [5, 6, 7, 8]])] });
    const [, geometry] = readGeometry(bytes, openChunk(bytes));

    bytes.fill(0);

    expect(geometry?.colors?.subarray(0, 4)).toEqual(Uint8Array.from([1, 2, 3, 4]));
    expect(geometry?.nightColors?.subarray(0, 4)).toEqual(Uint8Array.from([5, 6, 7, 8]));
    expect(geometry?.positions[3]).toBe(1);
    expect(geometry?.meshes[0]?.indices).toEqual(Uint16Array.from([0, 1, 2]));
  });

  it("should refuse a geometry that keeps its vertices as one graphics card takes them", () => {
    const [error, geometry] = read({ ...SQUARE, format: 0x01000022 });

    expect(error).toBeInstanceOf(ModelFileError);
    expect(error?.code).toBe(EModelFileErrorCode.UNSUPPORTED_GEOMETRY);
    expect(error?.message).toBe("The geometry keeps its vertices as one graphics card takes them, which is not read, at byte 24");
    expect(geometry).toBeNull();
  });

  it("should refuse the counts the engine refuses", () => {
    const refused: ReadonlyArray<IGeometryInit> = [
      { vertexCount: 65536 },
      { vertexCount: -1 },
      { triangleCount: -1 },
      { format: 0x00090022 },
    ];

    for (const init of refused) {
      const [error, geometry] = read(init);

      expect(error?.code).toBe(EModelFileErrorCode.INVALID_COUNT);
      expect(error?.offset).toBe(24);
      expect(geometry).toBeNull();
    }

    expect(read({ vertexCount: 65536, triangleCount: 3, format: 0x00020022 })[0]?.reason)
      .toBe("The geometry says it has 65536 vertices, 3 triangles and 2 sets of texture coordinates, and the engine takes fewer than 65536 vertices and 8 sets at most");
  });

  it("should take a geometry of 8 sets of texture coordinates", () => {
    expect(read({ format: 0x00080022 })[1]?.textureCoordinates.length).toBe(8);
  });

  it("should return an error when the struct is too short to hold its header, or is not there", () => {
    const short = buildChunk(0x0F, join(buildStruct(buildGeometryStruct(SQUARE).subarray(0, 15)), buildMaterialList([]), buildExtension()));
    const missing = buildChunk(0x0F, join(buildMaterialList([]), buildExtension()));

    expect(readGeometry(short, openChunk(short))[0]?.message).toBe("The struct of a geometry takes 16 bytes, and 15 are there, at byte 24");
    expect(readGeometry(missing, openChunk(missing))[0]?.reason).toBe("There is no chunk of type 0x1");
  });

  it("should return an error when the struct ends before the header of its morph target does", () => {
    const struct = buildGeometryStruct({ ...SQUARE, colors: [[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]], textureCoordinates: [[[0, 0], [1, 0], [1, 1], [0, 1]]] });
    const bytes = buildChunk(0x0F, join(buildStruct(struct.subarray(0, 103)), buildMaterialList([]), buildExtension()));
    const [error, geometry] = readGeometry(bytes, openChunk(bytes));

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.message).toBe("A geometry of 4 vertices and 2 triangles takes 104 bytes, and 103 are there, at byte 24");
    expect(geometry).toBeNull();
  });

  it("should return an error when the struct ends before its positions or its normals do", () => {
    const struct = buildGeometryStruct({ ...SQUARE, normals: [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]] });

    for (const length of [56, 103, 104, 151]) {
      const bytes = buildChunk(0x0F, join(buildStruct(struct.subarray(0, length)), buildMaterialList([]), buildExtension()));
      const [error] = readGeometry(bytes, openChunk(bytes));

      expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
      expect(error?.reason).toBe(`A geometry of 4 vertices and 2 triangles takes 152 bytes, and ${length} are there`);
    }
  });

  it("should count the surface values of an older geometry in what its struct takes", () => {
    const struct = buildGeometryStruct({ ...SQUARE, surfaceValues: [1, 1, 1] }).subarray(0, 67);
    const bytes = buildChunk(0x0F, join(buildStruct(struct, OLDEST_LIBRARY_ID), buildMaterialList([]), buildExtension()));

    expect(readGeometry(bytes, openChunk(bytes))[0]?.reason).toBe("A geometry of 4 vertices and 2 triangles takes 68 bytes, and 67 are there");
  });

  it("should return an error for a number of vertices or of triangles the struct could not hold", () => {
    expect(read({ ...SQUARE, vertexCount: 65535 })[0]?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(read({ ...SQUARE, triangleCount: 0x7FFFFFFF })[0]?.code).toBe(EModelFileErrorCode.TRUNCATED);
  });

  it("should return an error for a geometry without a material list, and hand on the error of its materials", () => {
    const missing = buildChunk(0x0F, join(buildStruct(buildGeometryStruct(SQUARE)), buildExtension()));
    const [error] = read({ ...SQUARE, materials: buildMaterialList([buildMaterial(), buildMaterial({ textured: 1 })]) });

    expect(readGeometry(missing, openChunk(missing))[0]?.reason).toBe("There is no chunk of type 0x8");
    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(error?.chunks).toEqual(["material 1"]);
  });

  it("should return an error for a geometry without an extension", () => {
    const bytes = buildChunk(0x0F, join(buildStruct(buildGeometryStruct(SQUARE)), buildMaterialList([buildMaterial()])));

    expect(readGeometry(bytes, openChunk(bytes))[0]?.reason).toBe("There is no chunk of type 0x3");
  });

  it("should refuse meshes that are neither triangle lists nor triangle strips, or are drawn without their indices", () => {
    for (const flags of [2, 4, 8, 0x10, 0x100, 0x101, 0xFF, 0x202, 0xFFFFFFFF]) {
      const [error, geometry] = read({ ...SQUARE, additions: [buildMeshes(flags, [[0, [0, 1, 2]]])] });

      expect(error?.code).toBe(EModelFileErrorCode.UNSUPPORTED_GEOMETRY);
      expect(geometry).toBeNull();
    }

    expect(read({ ...SQUARE, additions: [buildMeshes(2, [])] })[0]?.reason).toBe("The meshes have the flags 0x2, and only triangle lists and triangle strips are read");
  });

  it("should refuse a mesh that names a material its geometry does not have, and say which", () => {
    for (const material of [2, -1, 65536]) {
      const [error, geometry] = read({ ...SQUARE, additions: [buildMeshes(0, [[0, [0, 1, 2]], [material, [0, 2, 3]]])] });

      expect(error?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
      expect(error?.chunks).toEqual(["mesh 1"]);
      expect(geometry).toBeNull();
    }

    expect(read({ ...SQUARE, materials: buildMaterialList([]), additions: [buildMeshes(0, [[0, [0, 1, 2]]])] })[0]?.reason)
      .toBe("The mesh names material 0, and its geometry has 0");
  });

  it("should refuse a mesh that names a vertex its geometry does not have, and say where", () => {
    const [error, geometry] = read({ ...SQUARE, additions: [buildMeshes(0, [[0, [0, 1, 2]], [1, [0, 4, 3]]])] });

    expect(error?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
    expect(error?.chunks).toEqual(["mesh 1"]);
    expect(error?.reason).toBe("The mesh names vertex 4, and its geometry has 4");
    expect(error?.offset).toBe(openChunk(buildGeometry(SQUARE)).end - 8);
    expect(geometry).toBeNull();
  });

  it("should return an error when the meshes end before one of them does", () => {
    const whole = buildMeshes(0, [[0, [0, 1, 2]], [1, [0, 2, 3]]]);
    const cases: ReadonlyArray<readonly [number, string, ReadonlyArray<string>]> = [
      [23, "The start of the meshes takes 12 bytes, and 11 are there", []],
      [24, "The start of a mesh takes 8 bytes, and 0 are there", ["mesh 0"]],
      [43, "A mesh of 3 indices takes 20 bytes, and 19 are there", ["mesh 0"]],
      [51, "The start of a mesh takes 8 bytes, and 7 are there", ["mesh 1"]],
      [52, "A mesh of 3 indices takes 20 bytes, and 8 are there", ["mesh 1"]],
    ];

    for (const [length, reason, chunks] of cases) {
      const [error] = read({ ...SQUARE, additions: [buildChunk(0x50E, whole.subarray(12, length))] });

      expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
      expect(error?.reason).toBe(reason);
      expect(error?.chunks).toEqual(chunks);
    }
  });

  it("should refuse a triangle that names a material or a vertex its geometry does not have, when the meshes are made from the triangles", () => {
    const stray: ReadonlyArray<IGeometryInit["triangles"]> = [
      [[0, 1, 2, 0], [0, 2, 3, 2]],
      [[0, 1, 2, 0], [4, 2, 3, 1]],
      [[0, 1, 2, 0], [0, 4, 3, 1]],
      [[0, 1, 2, 0], [0, 2, 4, 1]],
    ];

    for (const triangles of stray) {
      const [error, geometry] = read({ ...SQUARE, triangles, additions: [] });

      expect(error?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
      expect(error?.chunks).toEqual(["triangle 1"]);
      expect(error?.offset).toBe(48);
      expect(geometry).toBeNull();
    }

    expect(read({ ...SQUARE, triangles: [[0, 1, 5, 3]], additions: [] })[0]?.reason)
      .toBe("The triangle names material 3 and the vertices 0, 1, 5, and its geometry has 2 materials and 4 vertices");
  });

  it("should return an error when the night colors are shorter than the vertices take", () => {
    const short = buildNightColors([[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]]);

    expect(read({ ...SQUARE, additions: [short] })[0]?.reason).toBe("The night colors of 4 vertices takes 20 bytes, and 16 are there");
    expect(read({ ...SQUARE, additions: [buildChunk(0x0253F2F9, [1, 0])] })[0]?.reason).toBe("The start of the night colors takes 4 bytes, and 2 are there");
  });

  it("should hand on the error of a skin that is too short", () => {
    const skin = buildSkin({ boneIndices: [[0, 0, 0, 0]], weights: [[1, 0, 0, 0]], matrices: [toBoneMatrix(IDENTITY)] });
    const [error, geometry] = read({ ...SQUARE, additions: [skin] });

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.reason).toBe("A skin of 1 bones for 4 vertices takes 148 bytes, and 100 are there");
    expect(geometry).toBeNull();
  });

  it("should return an error when an addition does not fit in the extension of a geometry", () => {
    const bytes = buildChunk(0x0F, join(buildStruct(buildGeometryStruct(SQUARE)), buildMaterialList([buildMaterial()]), buildChunk(0x03, buildMeshes(0, []).subarray(0, 20))));

    expect(readGeometry(bytes, openChunk(bytes))[0]?.code).toBe(EModelFileErrorCode.OVERRUN);
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = buildGeometry(SQUARE);
    const copy = bytes.slice();

    readGeometry(bytes, openChunk(bytes));

    expect(bytes).toEqual(copy);
  });
});
