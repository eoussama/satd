import type {
  IArchive,
  IArchiveEntry,
  IAtomic,
  IBone,
  IByteSource,
  IClump,
  ICollisionBounds,
  IDefinitionFile,
  IDictionaryParent,
  IEnvironmentMap,
  IExtension,
  IFileList,
  IFrame,
  IGeometry,
  IHighlight,
  ILine,
  ILineProblem,
  IListedFile,
  IMaterial,
  IMatrix,
  IMesh,
  IReflection,
  ISkin,
  ITextureName,
  IVehicleColorList,
  IVehicleColors,
  TArchiveEntryKind,
  TAtomicFlag,
  TAtomicPipeline,
  TBoneFlag,
  TCollisionFormat,
  TGeometryFlag,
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



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

describe("the models", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(models).sort()).toEqual([
      "ARCHIVE_ENTRY_SIZE",
      "ARCHIVE_HEADER_SIZE",
      "ARCHIVE_NAME_SIZE",
      "ARCHIVE_SECTOR_SIZE",
      "ARCHIVE_TAG",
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
      "MAX_LINE_LENGTH",
      "ModelFileError",
      "checkChunkSize",
      "cleanLine",
      "findArchiveEntry",
      "findModelChunk",
      "findStruct",
      "locate",
      "measureArchiveDirectory",
      "parseArchive",
      "parseClump",
      "parseCollisionFile",
      "parseDefinitionFile",
      "parseFileList",
      "parseVehicleColors",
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
    expectType<IArchive>();
    expectType<IArchiveEntry>();
    expectType<IAtomic>();
    expectType<IBone>();
    expectType<IByteSource>();
    expectType<IClump>();
    expectType<ICollisionBounds>();
    expectType<IDefinitionFile>();
    expectType<IDictionaryParent>();
    expectType<IEnvironmentMap>();
    expectType<IExtension>();
    expectType<IFileList>();
    expectType<IFrame>();
    expectType<IGeometry>();
    expectType<IHighlight>();
    expectType<ILine>();
    expectType<ILineProblem>();
    expectType<IListedFile>();
    expectType<IMaterial>();
    expectType<IMatrix>();
    expectType<IMesh>();
    expectType<IReflection>();
    expectType<ISkin>();
    expectType<ITextureName>();
    expectType<IVehicleColorList>();
    expectType<IVehicleColors>();
    expectType<TArchiveEntryKind>();
    expectType<TAtomicFlag>();
    expectType<TAtomicPipeline>();
    expectType<TBoneFlag>();
    expectType<TCollisionFormat>();
    expectType<TGeometryFlag>();
    expectType<TListedFileKind>();
    expectType<TModelChunkType>();
    expectType<TModelExtensionType>();
    expectType<TModelDefinition>();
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
    expect(source.readings).toEqual([[0, 8], [0, 72], [4096, 2048]]);
  });
});
