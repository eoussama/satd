import type { IDecodedTexture, IGameCache, IGameFile, IGameFolder, IGameLoad, IGamePart, IGameProblem, ILibraryFile, ILibraryTexture, ILoadedDictionary, ILoadedFile, ILoadedFontData, ILoadedFontSheets, ILoadedLibrary, ILoadedPicture, ISourceFile, TGamePart, TGameProblemCode } from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as game from "../src/index.ts";
import { buildFile } from "./builders/file.builder.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

describe("the game", () => {
  it("should export its constants, enums and helpers, and nothing else", () => {
    expect(Object.keys(game).sort()).toEqual([
      "BUTTONS_PATH",
      "EGamePart",
      "EGameProblemCode",
      "EMPTY_GAME_CACHE",
      "FONT_DATA_PATH",
      "FONT_SHEETS_PATH",
      "GAME_DICTIONARIES",
      "GAME_PART_PATHS",
      "HUD_PATH",
      "LIBRARY_EXTENSION",
      "LIBRARY_FOLDER",
      "MODEL_ARCHIVE_PATHS",
      "PARTICLE_PATH",
      "SAMAPS_PATH",
      "SAMP_LIBRARIES",
      "VEHICLE_PREVIEW_PATH",
      "decodeNamedTexture",
      "findGameFolder",
      "getLibraryPath",
      "hashBytes",
      "isLibraryPlace",
      "listLibraries",
      "loadDictionary",
      "loadFontData",
      "loadFontSheets",
      "loadGameFile",
      "loadLibrary",
      "loadPicture",
      "loadSprite",
      "splitPath",
      "toPathKey",
    ]);
  });

  it("should export its types", () => {
    expectType<IDecodedTexture<string>>();
    expectType<IGameCache>();
    expectType<IGameFile>();
    expectType<IGameFolder>();
    expectType<IGameLoad>();
    expectType<IGamePart>();
    expectType<IGameProblem>();
    expectType<ILibraryFile>();
    expectType<ILibraryTexture>();
    expectType<ILoadedDictionary>();
    expectType<ILoadedFile>();
    expectType<ILoadedFontData>();
    expectType<ILoadedFontSheets>();
    expectType<ILoadedLibrary>();
    expectType<ILoadedPicture>();
    expectType<ISourceFile>();
    expectType<TGamePart>();
    expectType<TGameProblemCode>();
  });

  it("should find a game in a listing and tell what it lacks", () => {
    const folder = game.findGameFolder([buildFile("GTA San Andreas\\data\\fonts.dat"), buildFile("GTA San Andreas\\models\\fonts.txd")]);

    expect(folder.root).toBe("GTA San Andreas");
    expect(folder.files.has(game.toPathKey(game.FONT_DATA_PATH))).toBe(true);
    expect(folder.files.has(game.toPathKey(game.FONT_SHEETS_PATH))).toBe(true);
    expect(folder.parts.filter(part => part.message === null).map(part => part.part)).toEqual([game.EGamePart.FONT_DATA, game.EGamePart.FONT_SHEETS]);
  });

  it("should list the libraries of a game and find the file of each the way the client does", () => {
    const folder = game.findGameFolder([buildFile("models/hud.txd"), buildFile("models/txd/LD_SPAC.txd"), buildFile("SAMP/samaps.txd")]);
    const libraries = game.listLibraries(folder);

    expect(libraries.map(library => library.name)).toEqual(["hud", "LD_SPAC", "samaps"]);
    expect(libraries.map(library => folder.files.get(game.toPathKey(game.getLibraryPath(library.name)))?.path)).toEqual(["models/hud.txd", "models/txd/LD_SPAC.txd", "SAMP/samaps.txd"]);
  });
});
