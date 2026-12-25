import type { ISourceFile } from "@satd/game";

import type { ICustomEntry } from "../types/custom.type.ts";

import { hashBytes } from "@satd/game";
import { parseDefinitionFile } from "@satd/models";
import { toModelTable } from "@satd/preview";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createCustom } from "../../test/custom.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { writeCustomFiles } from "../storage/customs.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { checkBase, findCustomFiles, isCustomPlace, readWhole } from "./files.helper.ts";



const [SHAPE, TEXTURES] = [Uint8Array.from([1, 2, 3]), Uint8Array.from([4, 5])];
const CHAIR: ICustomEntry = {
  model: -2000,
  base: 1500,
  shape: { name: "chair.dff", size: SHAPE.length, hash: hashBytes(SHAPE) },
  textures: { name: "chair.txd", size: TEXTURES.length, hash: hashBytes(TEXTURES) },
};
const TABLE = toModelTable([parseDefinitionFile(new TextEncoder().encode([
  "objs",
  "1500, test_crate, test_crates, 150, 0",
  "end",
  "peds",
  "7, male01, male01, CIVMALE, STAT_GUY, man, 110F, 0, null, 6, 7",
  "end",
  "cars",
  "411, infernus, infernus, car, INFERNUS, INFERNUS, null, normal, 10, 0, 0, -1, 0.7, 0.7, 0",
  "end",
].join("\r\n")))]);

describe("the files of a custom model", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be told from those of the game by their place, and from those of another by its number", () => {
    expect(isCustomPlace("custom/1500/-2000.dff")).toBe(true);
    expect(isCustomPlace("models/gta3.img/infernus.dff")).toBe(false);
    expect(isCustomPlace("custom/1500/-2000.dff", -2000)).toBe(true);
    expect(isCustomPlace("custom/1500/-20001.dff", -2000)).toBe(false);
  });

  it("should be found where the browser keeps them, each under its place", async () => {
    await writeCustomFiles(new Map([[CHAIR.shape.hash, SHAPE], [CHAIR.textures.hash, TEXTURES]]));

    expect(await findCustomFiles(CHAIR, new Map())).toEqual([
      { path: "custom/1500/-2000.dff", size: 3, hash: CHAIR.shape.hash, bytes: SHAPE },
      { path: "custom/1500/-2000.txd", size: 2, hash: CHAIR.textures.hash, bytes: TEXTURES },
    ]);
  });

  it("should be taken from what is at hand first, under whatever number", async () => {
    const held = new Map<string, ISourceFile>([
      ["custom/1500/-3000.dff", { path: "custom/1500/-3000.dff", size: 3, hash: CHAIR.shape.hash, bytes: SHAPE }],
      ["custom/1500/-3000.txd", { path: "custom/1500/-3000.txd", size: 2, hash: CHAIR.textures.hash, bytes: TEXTURES }],
    ]);

    expect((await findCustomFiles(CHAIR, held))?.map(file => file.path)).toEqual(["custom/1500/-2000.dff", "custom/1500/-2000.txd"]);
  });

  it("should be none when the browser lacks one of the two", async () => {
    await writeCustomFiles(new Map([[CHAIR.shape.hash, SHAPE]]));

    expect(await findCustomFiles(CHAIR, new Map())).toBeNull();
  });

  it("should be read whole as they are handed over", async () => {
    expect(await readWhole(new Blob([SHAPE]))).toEqual(SHAPE);
  });
});

describe("what a custom model is based on", () => {
  it("should be a skin for a skin, and an object of the map for an object", () => {
    expect(checkBase(createCustom(-2000, 1500), TABLE)).toBeNull();
    expect(checkBase(createCustom(20001, 7), TABLE)).toBeNull();
    expect(checkBase(createCustom(20001, 1500), TABLE)).toMatch(/^test_crate \(1500\) is no skin\./);
    expect(checkBase(createCustom(-2000, 411), TABLE)).toMatch(/^infernus \(411\) is no object of the map\./);
    expect(checkBase(createCustom(-2000, 9999), TABLE)).toMatch(/^Model 9999 is no object of the map\./);
  });

  it("should be left as it is while nothing tells what each number is", () => {
    expect(checkBase(createCustom(-2000, 411), null)).toBeNull();
  });
});
