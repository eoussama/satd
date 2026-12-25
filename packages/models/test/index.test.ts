import type {
  IAnimatedClumpDefinition,
  IAnimationEntry,
  IAnimationGroup,
  IAnimationGroups,
  IAnimationKey,
  IAnimationTrack,
  IArchive,
  IArchiveEntry,
  IAtomic,
  IBone,
  IByteSource,
  IClump,
  IClumpDefinition,
  ICollisionBounds,
  IDefinitionFile,
  IDictionaryParent,
  IEnvironmentMap,
  IExtension,
  IFileList,
  IFrame,
  IGeometry,
  IHandlingFile,
  IHighlight,
  ILine,
  ILineProblem,
  IListedFile,
  IMaterial,
  IMatrix,
  IMesh,
  IObjectDefinition,
  IQuaternion,
  IReflection,
  ISkin,
  ISkinDefinition,
  ITextureName,
  IVehicleColorList,
  IVehicleColors,
  IVehicleDefinition,
  IVehicleHandling,
  IVehicleWheels,
  IWeaponDefinition,
  TAnimationKeyKind,
  TArchiveEntryKind,
  TAtomicFlag,
  TAtomicPipeline,
  TBoneFlag,
  TCollisionFormat,
  TGeometryFlag,
  THandlingLine,
  TListedFileKind,
  TModelChunkType,
  TModelDefinition,
  TModelExtensionType,
  TModelFileErrorCode,
  TModelKind,
  TObjectFlag,
  TScanned,
  TVehicleKind,
} from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as models from "../src/index.ts";
import { buildArchive, toSource } from "./builders/archive.builder.ts";
import { toText } from "./builders/bytes.builder.ts";
import { buildChunk } from "./builders/chunk.builder.ts";
import { buildAtomic, buildClump } from "./builders/clump.builder.ts";
import { buildCollision } from "./builders/collision.builder.ts";
import { buildGeometry, buildMeshes } from "./builders/geometry.builder.ts";
import { buildMaterial, buildMaterialList, buildTexture } from "./builders/material.builder.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * A small vehicle file: two frames, one geometry of one triangle with a textured material, one atomic,
 * and the collision model a vehicle carries
 */
const KART = buildClump({
  frames: [{ name: "kart2" }, { name: "chassis", parent: 0 }],
  geometries: [buildGeometry({
    positions: [[0, 0, 0], [1, 0, 0], [0, 1, 0]],
    materials: buildMaterialList([buildMaterial({ texture: buildTexture("kartbody") })]),
    additions: [buildMeshes(0, [[0, [0, 1, 2]]])],
  })],
  atomics: [buildAtomic({ frame: 1 })],
  additions: [buildChunk(0x0253F2FA, buildCollision({ name: "kart2_col", min: [-1, -2, -0.5], max: [1, 2, 0.5], radius: 2.5 }))],
});

describe("the models", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(models).sort()).toEqual([
      "ARCHIVE_ENTRY_SIZE",
      "ARCHIVE_HEADER_SIZE",
      "ARCHIVE_NAME_SIZE",
      "ARCHIVE_SECTOR_SIZE",
      "ARCHIVE_TAG",
      "EAnimationKeyKind",
      "EArchiveEntryKind",
      "EAtomicFlag",
      "EAtomicPipeline",
      "EBoneFlag",
      "ECollisionFormat",
      "EGeometryFlag",
      "EListedFileKind",
      "EModelChunkType",
      "EModelExtensionType",
      "EModelFileErrorCode",
      "EModelKind",
      "EObjectFlag",
      "EVehicleKind",
      "IDLE_ANIMATION_PLACE",
      "MAX_ARCHIVE_ENTRIES",
      "MAX_LINE_LENGTH",
      "ModelFileError",
      "PLAYER_ANIMATION_GROUP",
      "checkChunkSize",
      "cleanLine",
      "cutCollisionFile",
      "findAnimation",
      "findAnimationGroup",
      "findArchiveEntry",
      "findHandling",
      "findModelChunk",
      "findStruct",
      "listAnimations",
      "locate",
      "measureArchiveDirectory",
      "parseAnimationGroups",
      "parseArchive",
      "parseClump",
      "parseCollisionFile",
      "parseDefinitionFile",
      "parseFileList",
      "parseHandlingFile",
      "parseVehicleColors",
      "readAnimation",
      "readArchive",
      "readArchiveEntry",
      "readExtension",
      "readFloats",
      "readFrames",
      "readGeometry",
      "readLines",
      "readMaterials",
      "readModelChunk",
      "readSkin",
      "readString",
      "readVector",
      "scanLine",
      "scanValues",
    ]);
  });

  it("should export its types", () => {
    expectType<IAnimatedClumpDefinition>();
    expectType<IAnimationEntry>();
    expectType<IAnimationGroup>();
    expectType<IAnimationGroups>();
    expectType<IAnimationKey>();
    expectType<IAnimationTrack>();
    expectType<IArchive>();
    expectType<IArchiveEntry>();
    expectType<IAtomic>();
    expectType<IBone>();
    expectType<IByteSource>();
    expectType<IClump>();
    expectType<IClumpDefinition>();
    expectType<ICollisionBounds>();
    expectType<IDefinitionFile>();
    expectType<IDictionaryParent>();
    expectType<IEnvironmentMap>();
    expectType<IExtension>();
    expectType<IFileList>();
    expectType<IFrame>();
    expectType<IGeometry>();
    expectType<IHandlingFile>();
    expectType<IHighlight>();
    expectType<ILine>();
    expectType<ILineProblem>();
    expectType<IListedFile>();
    expectType<IMaterial>();
    expectType<IMatrix>();
    expectType<IMesh>();
    expectType<IObjectDefinition>();
    expectType<IQuaternion>();
    expectType<IReflection>();
    expectType<ISkin>();
    expectType<ISkinDefinition>();
    expectType<ITextureName>();
    expectType<IVehicleColorList>();
    expectType<IVehicleColors>();
    expectType<IVehicleDefinition>();
    expectType<IVehicleHandling>();
    expectType<IVehicleWheels>();
    expectType<IWeaponDefinition>();
    expectType<TAnimationKeyKind>();
    expectType<TArchiveEntryKind>();
    expectType<TAtomicFlag>();
    expectType<TAtomicPipeline>();
    expectType<TBoneFlag>();
    expectType<TCollisionFormat>();
    expectType<TGeometryFlag>();
    expectType<THandlingLine>();
    expectType<TListedFileKind>();
    expectType<TModelChunkType>();
    expectType<TModelDefinition>();
    expectType<TModelExtensionType>();
    expectType<TModelFileErrorCode>();
    expectType<TModelKind>();
    expectType<TObjectFlag>();
    expectType<TScanned<"ds">>();
    expectType<TVehicleKind>();
  });

  it("should take one file out of an archive by its name, reading its directory and its sectors alone", async () => {
    const source = toSource(buildArchive([
      { name: "infernus.txd", content: [1, 2, 3] },
      { name: "infernus.dff", content: [4, 5, 6, 7] },
    ]));
    const [error, archive] = await models.readArchive(source);
    const entry = models.findArchiveEntry(archive ?? { entries: [] }, "Infernus", models.EArchiveEntryKind.MODEL);
    const [, bytes] = await models.readArchiveEntry(source, entry ?? { name: "", kind: "dff", offset: 0, size: 0 });

    expect(error).toBeNull();
    expect(bytes?.subarray(0, 5)).toEqual(Uint8Array.from([4, 5, 6, 7, 0]));
    expect(source.readings).toEqual([[0, 8], [8, 64], [4096, 2048]]);
  });

  it("should take a model number to the model a preview draws: its definition, its file out of the archives, its clump and its bounds", async () => {
    const definitions = models.parseDefinitionFile(Uint8Array.from(toText("cars\r\n700, kart2, karts, car, KART2, KART2, null, normal, 10, 0, 0, -1, 0.5, 0.5, 0\r\nend\r\n")));
    const list = models.parseFileList(Uint8Array.from(toText("IMG SAMP\\CUSTOM.IMG\r\nIMG MODELS\\GTA3.IMG\r\n")));
    const custom = toSource(buildArchive([{ name: "other.dff", content: [9] }]));
    const stock = toSource(buildArchive([{ name: "KART2.DFF", content: KART }, { name: "karts.txd", content: [1] }]));
    const definition = definitions.models.find(model => model.id === 700);
    const archives = await Promise.all([custom, stock].map(async source => models.readArchive(source)));
    const entries = archives.map(([, archive]) => models.findArchiveEntry(archive ?? { entries: [] }, definition?.modelName ?? "", models.EArchiveEntryKind.MODEL));
    const [, bytes] = await models.readArchiveEntry(stock, entries[1] ?? { name: "", kind: "dff", offset: 0, size: 0 });
    const [error, clump] = models.parseClump(bytes ?? new Uint8Array(0));
    const [, bounds] = models.parseCollisionFile(clump?.collision ?? new Uint8Array(0));

    expect(list.files.map(file => file.path)).toEqual(["SAMP\\CUSTOM.IMG", "MODELS\\GTA3.IMG"]);
    expect(definition).toMatchObject({ kind: models.EModelKind.VEHICLE, vehicleKind: models.EVehicleKind.CAR, dictionaryName: "karts" });
    expect(entries.map(entry => entry?.name)).toEqual([undefined, "KART2"]);
    expect(error).toBeNull();
    expect(clump?.frames.map(frame => frame.name)).toEqual(["kart2", "chassis"]);
    expect(clump?.atomics).toEqual([{ frame: 1, geometry: 0, flags: models.EAtomicFlag.COLLISION_TEST | models.EAtomicFlag.RENDER, pipeline: null }]);
    expect(clump?.geometries[0]?.meshes).toEqual([{ material: 0, indices: Uint16Array.from([0, 1, 2]) }]);
    expect(clump?.geometries[0]?.materials[0]?.texture).toEqual({ name: "kartbody", maskName: "" });
    expect(bounds).toEqual([{ format: "COL3", name: "kart2_col", modelId: 0, min: { x: -1, y: -2, z: -0.5 }, max: { x: 1, y: 2, z: 0.5 }, center: { x: 0, y: 0, z: 0 }, radius: 2.5 }]);
    expect(stock.readings).toEqual([[0, 8], [8, 64], [2048, 2048]]);
  });

  it("should give an error and never throw for a model file that is damaged, whatever of it is damaged", () => {
    for (let index = 0; index < KART.length; index++) {
      const damaged = KART.slice();

      damaged[index] = (damaged[index] ?? 0) ^ 0xFF;

      const [error, clump] = models.parseClump(damaged);

      expect(error === null ? clump : error).not.toBeNull();
      expect(error === null || error instanceof models.ModelFileError).toBe(true);
    }
  });
});
