import type { ICustomModel, ICustomModelFiles, IDecodedTexture, IGameArchive, IGameBounds, IGameCache, IGameDefinitions, IGameFile, IGameFolder, IGameLoad, IGameModel, IGameModels, IGamePart, IGamePreview, IGameProblem, ILibraryFile, ILibraryTexture, ILoadedAnimation, ILoadedArchive, ILoadedBounds, ILoadedDefinitions, ILoadedDictionary, ILoadedFile, ILoadedFontData, ILoadedFontSheets, ILoadedLibrary, ILoadedModel, ILoadedPicture, ILoadedPreview, ILoadedPreviews, ILoadedTextures, IRefreshedGame, IScreenNeeds, ISourceFile, IStoredGame, TGamePart, TGameProblemCode } from "../src/index.ts";

import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { buildDisplayList } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { createSurface, paintDisplayList } from "@satd/raster";
import { describe, expect, it } from "vitest";

import * as game from "../src/index.ts";
import { buildDictionary, buildDxt3Block, buildTexture } from "./builders/dictionary.builder.ts";
import { buildFile } from "./builders/file.builder.ts";
import { buildFontData, TEST_FONT_DATA } from "./builders/font-data.builder.ts";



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
      "ANIMATIONS_PATH",
      "ANIMATION_GROUPS_PATH",
      "BOUNDS_NAME",
      "BUTTONS_PATH",
      "BUTTON_TEXTURES",
      "CLIENT_ARCHIVE_PATHS",
      "COLLISION_ARCHIVE_PATHS",
      "CUSTOM_DEFINITIONS_PATH",
      "CUSTOM_FOLDER",
      "CUSTOM_OBJECT_MODELS",
      "CUSTOM_SKIN_MODELS",
      "DEFAULT_DEFINITION_PATHS",
      "DEFAULT_LIST_PATH",
      "EGamePart",
      "EGameProblemCode",
      "EMPTY_DICTIONARIES",
      "EMPTY_GAME_CACHE",
      "EMPTY_GAME_MODELS",
      "FONT_DATA_PATH",
      "FONT_SHEETS_PATH",
      "GAME_DICTIONARIES",
      "GAME_PART_PATHS",
      "GAME_STORE_VERSION",
      "HANDLING_PATH",
      "HUD_PATH",
      "LIBRARY_EXTENSION",
      "LIBRARY_FOLDER",
      "MAP_LIST_PATH",
      "MAX_KEPT_MODELS",
      "MAX_KEPT_PREVIEWS",
      "MODEL_ARCHIVE_PATHS",
      "NO_MODEL",
      "PARTICLE_PATH",
      "PREVIEW_PATHS",
      "SAMAPS_PATH",
      "SAMP_DEFINITIONS_PATH",
      "SAMP_LIBRARIES",
      "VEHICLE_PAINTS_PATH",
      "VEHICLE_PREVIEW_PATH",
      "VEHICLE_TEXTURES_PATH",
      "addCustomModel",
      "bindModels",
      "decodeNamedTexture",
      "findArchivePath",
      "findCustomLibrary",
      "findCustomModel",
      "findGameFolder",
      "findLibraryPath",
      "getLibraryPath",
      "getScreenNeeds",
      "hasGameFile",
      "hashBytes",
      "isLibraryPlace",
      "listCustomModels",
      "listLibraries",
      "listPreviews",
      "loadArchive",
      "loadArchiveBounds",
      "loadArchiveEntry",
      "loadArchiveFile",
      "loadBounds",
      "loadDefinitions",
      "loadDictionary",
      "loadFontData",
      "loadFontSheets",
      "loadGameFile",
      "loadIdleAnimation",
      "loadLibrary",
      "loadModel",
      "loadPicture",
      "loadPreview",
      "loadPreviews",
      "loadSprite",
      "loadTextures",
      "locateLibrary",
      "refreshGameCache",
      "removeCustomModel",
      "restoreGameCache",
      "splitPath",
      "storeGameCache",
      "toCustomDefinition",
      "toCustomPlace",
      "toEntryPlace",
      "toLineProblems",
      "toPathKey",
      "toSourceFile",
      "trimGameCache",
    ]);
  });

  it("should export its types", () => {
    expectType<ICustomModel>();
    expectType<ICustomModelFiles>();
    expectType<IDecodedTexture<string>>();
    expectType<IGameArchive>();
    expectType<IGameBounds>();
    expectType<IGameCache>();
    expectType<IGameDefinitions>();
    expectType<IGameFile>();
    expectType<IGameFolder>();
    expectType<IGameLoad>();
    expectType<IGameModel>();
    expectType<IGameModels>();
    expectType<IGamePart>();
    expectType<IGamePreview>();
    expectType<IGameProblem>();
    expectType<ILibraryFile>();
    expectType<ILibraryTexture>();
    expectType<ILoadedAnimation>();
    expectType<ILoadedArchive>();
    expectType<ILoadedBounds>();
    expectType<ILoadedDefinitions>();
    expectType<ILoadedDictionary>();
    expectType<ILoadedFile>();
    expectType<ILoadedFontData>();
    expectType<ILoadedFontSheets>();
    expectType<ILoadedLibrary>();
    expectType<ILoadedModel>();
    expectType<ILoadedPicture>();
    expectType<ILoadedPreview>();
    expectType<ILoadedPreviews>();
    expectType<ILoadedTextures>();
    expectType<IRefreshedGame>();
    expectType<IScreenNeeds>();
    expectType<ISourceFile>();
    expectType<IStoredGame>();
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

  it("should take a screen of TextDraws from a listing of files to the pixels a player sees", async () => {
    const folder = game.findGameFolder([
      buildFile("GTA San Andreas/data/fonts.dat", buildFontData()),
      buildFile("GTA San Andreas/models/fonts.txd", buildDictionary([buildTexture({ name: "font1" }), buildTexture({ name: "font2" })])),
      buildFile("GTA San Andreas/models/pcbtns.txd", buildDictionary([buildTexture({ name: "up", level: buildDxt3Block(15, 0x001F) })])),
      buildFile("GTA San Andreas/models/txd/LD_SPAC.txd", buildDictionary([buildTexture({ name: "white", level: buildDxt3Block(15, 0xF800) })])),
    ]);
    const fonts = await game.loadFontData(folder);
    const list = buildDisplayList([
      createTextDraw({ id: "text", name: "text", text: "Ag ~u~", font: EFont.SUBTITLES, position: { x: 20, y: 20 } }),
      createTextDraw({ id: "menu", name: "menu", text: "Ag", font: EFont.GOTHIC, position: { x: 20, y: 60 } }),
      createTextDraw({ id: "sprite", name: "sprite", text: "LD_SPAC:white", font: EFont.SPRITE, position: { x: 320, y: 224 }, textSize: { x: 8, y: 8 }, color: 0xFFFFFFFF }),
    ], fonts.data ?? APPROXIMATE_FONT_DATA, { width: 640, height: 448 });
    const loaded = await game.loadTextures(folder, list, fonts.cache);
    const [, surface] = createSurface(640, 448);
    const [error, painting] = paintDisplayList(surface ?? { width: 0, height: 0, pixels: new Uint8Array(0) }, list, loaded.textures);

    expect(fonts.data).toEqual(TEST_FONT_DATA);
    expect(loaded.problems).toEqual([]);
    expect(game.getScreenNeeds(list).libraries).toEqual(["LD_SPAC"]);
    expect(error).toBeNull();
    expect(painting?.skipped).toEqual([]);
    expect(painting?.surface.pixels.subarray((226 * 640 + 322) * 4, (226 * 640 + 322) * 4 + 4)).toEqual(Uint8Array.from([255, 0, 0, 255]));
    expect(Array.from(loaded.cache.files.keys())).toEqual(["data/fonts.dat", "models/fonts.txd", "models/txd/ld_spac.txd", "models/pcbtns.txd"]);
  });

  it("should give problems, and never throw, for files that are cut short anywhere", async () => {
    const dictionary = buildDictionary([buildTexture({ name: "font1" }), buildTexture({ name: "font2" }), buildTexture({ name: "up" })]);
    const data = buildFontData();
    const list = buildDisplayList([
      createTextDraw({ id: "text", name: "text", text: "Ag ~u~", font: EFont.SUBTITLES }),
      createTextDraw({ id: "sprite", name: "sprite", text: "hud:font1", font: EFont.SPRITE }),
    ], APPROXIMATE_FONT_DATA, { width: 640, height: 448 });
    const codes = new Set<string>();

    for (let length = 0; length < dictionary.length; length += 3) {
      const cut = dictionary.subarray(0, length);
      const folder = game.findGameFolder([
        buildFile("data/fonts.dat", data.subarray(0, Math.floor(data.length * length / dictionary.length))),
        buildFile("models/fonts.txd", cut),
        buildFile("models/hud.txd", cut),
        buildFile("models/pcbtns.txd", cut),
      ]);
      const fonts = await game.loadFontData(folder);
      const library = await game.loadLibrary(folder, "hud", fonts.cache);
      const loaded = await game.loadTextures(folder, list, library.cache);
      const restored = game.restoreGameCache(game.storeGameCache(loaded.cache));

      [...fonts.problems, ...library.problems, ...loaded.problems, ...restored.problems].forEach(problem => codes.add(problem.code));

      expect(fonts.data).toBeNull();
      expect(loaded.textures.sprites.size + loaded.textures.sheets.size + loaded.textures.buttons.size).toBe(0);
      expect(restored.cache.files.size).toBe(4);
    }

    expect(Array.from(codes).sort()).toEqual([game.EGameProblemCode.INVALID_DICTIONARY, game.EGameProblemCode.INVALID_FONT_DATA]);
  });

  it("should list the libraries of a game and find the file of each the way the client does", () => {
    const folder = game.findGameFolder([buildFile("models/hud.txd"), buildFile("models/txd/LD_SPAC.txd"), buildFile("SAMP/samaps.txd")]);
    const libraries = game.listLibraries(folder);

    expect(libraries.map(library => library.name)).toEqual(["hud", "LD_SPAC", "samaps"]);
    expect(libraries.map(library => folder.files.get(game.toPathKey(game.getLibraryPath(library.name)))?.path)).toEqual(["models/hud.txd", "models/txd/LD_SPAC.txd", "SAMP/samaps.txd"]);
  });
});
