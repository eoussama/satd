import type { IDisplayList } from "@satd/layout";

import type { IGameCache } from "../../src/types/game-cache.type.ts";
import type { IGameFolder } from "../../src/types/game-folder.type.ts";

import { EFontSheet, getGlyphQuad } from "@satd/fonts";
import { EButton, ECommandKind } from "@satd/layout";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { GAME_STORE_VERSION } from "../../src/consts/store.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { loadFontData } from "../../src/helpers/font.helper.ts";
import { hashBytes } from "../../src/helpers/hash.helper.ts";
import { loadTextures } from "../../src/helpers/screen.helper.ts";
import { refreshGameCache, restoreGameCache, storeGameCache } from "../../src/helpers/store.helper.ts";
import { buildDictionary, buildDxt3Block, buildTexture } from "../builders/dictionary.builder.ts";
import { buildFile } from "../builders/file.builder.ts";
import { buildFontData, TEST_FONT_DATA } from "../builders/font-data.builder.ts";



/**
 * @description
 * Copy a value the way a browser does when it stores one or hands one to a worker.
 * Every runtime the tests run in has it, though the language itself does not.
 */
const { structuredClone: clone } = globalThis as unknown as { structuredClone: <T>(value: T) => T };

/**
 * @description
 * The files of a small game, each under its path
 */
const FILES: Readonly<Record<string, Uint8Array>> = {
  "data/fonts.dat": buildFontData(),
  "models/fonts.txd": buildDictionary([buildTexture({ name: "font1", level: buildDxt3Block(13) }), buildTexture({ name: "font2" })]),
  "models/hud.txd": buildDictionary([buildTexture({ name: "radardisc", level: buildDxt3Block(5) })]),
  "models/pcbtns.txd": buildDictionary([buildTexture({ name: "up", level: buildDxt3Block(1) })]),
};

/**
 * @description
 * A display list that reads a sheet, a sprite and a button of the small game
 */
const LIST: IDisplayList = {
  commands: [
    { kind: ECommandKind.GLYPH, textdrawId: "text", rectangle: { left: 0, top: 0, right: 8, bottom: 8 }, sheet: EFontSheet.FONT1, texture: getGlyphQuad(33), color: 0xFFFFFFFF },
    { kind: ECommandKind.SPRITE, textdrawId: "sprite", rectangle: { left: 0, top: 0, right: 8, bottom: 8 }, name: { library: "hud", texture: "radardisc", dictionary: "hud", source: 0 }, color: 0xFFFFFFFF },
    { kind: ECommandKind.BUTTON, textdrawId: "text", rectangle: { left: 0, top: 0, right: 8, bottom: 8 }, button: EButton.UP, color: 0xFFFFFFFF },
  ],
  flushes: [],
  textdraws: [],
};

/**
 * @description
 * Build the folder of the small game
 *
 * @param changes - The files that differ from those of the small game, each under its path
 * @param reads - A list the path of a file is added to each time it is read
 * @returns The game's folder
 */
function buildGame(changes: Readonly<Record<string, Uint8Array>> = {}, reads: Array<string> = []): IGameFolder {
  return findGameFolder(Object.entries({ ...FILES, ...changes }).map(([path, bytes]) => buildFile(path, bytes, reads)));
}

/**
 * @description
 * Read everything the small game has that the editor draws with
 *
 * @returns What was read of the game
 */
async function readGame(): Promise<IGameCache> {
  const folder = buildGame();
  const fonts = await loadFontData(folder);

  return (await loadTextures(folder, LIST, fonts.cache)).cache;
}

describe("storeGameCache", () => {
  it("should give the files that were read, as the user's files hold them, under the version of the format", async () => {
    const stored = storeGameCache(await readGame());

    expect(stored.version).toBe(GAME_STORE_VERSION);
    expect(stored.files).toEqual(Object.entries(FILES).map(([path, bytes]) => ({ path, size: bytes.length, hash: hashBytes(bytes), bytes })));
  });

  it("should keep nothing that was decoded", async () => {
    expect(Object.keys(storeGameCache(await readGame()))).toEqual(["version", "files"]);
  });

  it("should give nothing but the version for a game nothing was read of", () => {
    expect(storeGameCache(EMPTY_GAME_CACHE)).toEqual({ version: GAME_STORE_VERSION, files: [] });
  });

  it("should give what a browser stores as it is, and no byte more than the files hold", async () => {
    const stored = storeGameCache(await readGame());
    const copy = clone(stored);

    expect(copy).toEqual(stored);
    expect(copy.files.map(file => file.bytes.buffer.byteLength)).toEqual(Object.values(FILES).map(bytes => bytes.length));
  });
});

describe("restoreGameCache", () => {
  it("should read back the files that were stored, with nothing decoded", async () => {
    const cache = await readGame();
    const restored = restoreGameCache(clone(storeGameCache(cache)));

    expect(restored.problems).toEqual([]);
    expect(restored.cache.files).toEqual(cache.files);
    expect(restored.cache.dictionaries.size).toBe(0);
    expect(restored.cache.sheets.size).toBe(0);
    expect(restored.cache.pictures.size).toBe(0);
  });

  it("should give what a screen needs with no folder, as the folder gave it", async () => {
    const cache = await readGame();
    const restored = restoreGameCache(clone(storeGameCache(cache)));
    const fonts = await loadFontData(null, restored.cache);
    const before = await loadTextures(null, LIST, cache);
    const after = await loadTextures(null, LIST, restored.cache);

    expect(fonts.data).toEqual(TEST_FONT_DATA);
    expect(after.problems).toEqual([]);
    expect(after.textures).toEqual(before.textures);
  });

  it("should give a problem and nothing for a value that is not what the editor stores", () => {
    for (const value of [null, undefined, "stored", 1, [], [{ version: GAME_STORE_VERSION, files: [] }], {}, { files: [] }, { version: "1", files: [] }]) {
      expect(restoreGameCache(value)).toEqual({
        cache: EMPTY_GAME_CACHE,
        problems: [{ code: EGameProblemCode.DAMAGED_STORE, path: null, message: "What was kept of the game is not what the editor stores." }],
      });
    }
  });

  it("should give a problem and nothing for what was stored in another version of the format", async () => {
    const stored = storeGameCache(await readGame());

    expect(restoreGameCache({ ...stored, version: 2 })).toEqual({
      cache: EMPTY_GAME_CACHE,
      problems: [{ code: EGameProblemCode.UNSUPPORTED_VERSION, path: null, message: "What was kept of the game is in version 2 of the format, and this editor reads version 1." }],
    });
    expect(restoreGameCache({ version: 0 }).problems.map(problem => problem.code)).toEqual([EGameProblemCode.UNSUPPORTED_VERSION]);
  });

  it("should give a problem and nothing for something of this version that holds no list of files", () => {
    for (const files of [undefined, null, "files", { 0: {} }]) {
      expect(restoreGameCache({ version: GAME_STORE_VERSION, files })).toEqual({
        cache: EMPTY_GAME_CACHE,
        problems: [{ code: EGameProblemCode.DAMAGED_STORE, path: null, message: "What was kept of the game holds no list of files." }],
      });
    }
  });

  it("should leave out an entry that is no file, give a problem for it, and read the others back", async () => {
    const { version, files } = storeGameCache(await readGame());
    const [fonts, sheets, hud, buttons] = files;
    const broken = [fonts, null, { ...sheets, bytes: Array.from(sheets?.bytes ?? []) }, { ...hud, size: "12" }, { ...buttons, hash: 7 }, { size: 1, hash: "", bytes: new Uint8Array(1) }, "file"];
    const restored = restoreGameCache({ version, files: broken });

    expect(Array.from(restored.cache.files.keys())).toEqual(["data/fonts.dat"]);
    expect(restored.problems).toEqual(Array.from({ length: 6 }, () => ({ code: EGameProblemCode.DAMAGED_STORE, path: null, message: "A file that was kept of the game is not what the editor stores." })));
  });

  it("should leave out a file whose bytes are not the ones that were stored, and read the others back", async () => {
    const { version, files } = storeGameCache(await readGame());
    const [fonts, sheets, hud, buttons] = files;
    const flipped = sheets?.bytes.slice() ?? new Uint8Array(1);

    flipped.set([(flipped.at(-1) ?? 0) ^ 1], flipped.length - 1);

    const restored = restoreGameCache({ version, files: [fonts, { ...sheets, bytes: flipped }, { ...hud, bytes: hud?.bytes.subarray(1) }, { ...buttons, size: (buttons?.size ?? 0) + 1 }] });

    expect(Array.from(restored.cache.files.keys())).toEqual(["data/fonts.dat"]);
    expect(restored.problems).toEqual(["models/fonts.txd", "models/hud.txd", "models/pcbtns.txd"].map(path => ({
      code: EGameProblemCode.DAMAGED_STORE,
      path,
      message: `${path} was damaged while it was kept: it is not the file its place, its size and its hash tell of.`,
    })));
  });

  it("should leave out a file whose hash or whose place is not its own", async () => {
    const { version, files } = storeGameCache(await readGame());
    const [fonts, sheets] = files;
    const restored = restoreGameCache({ version, files: [{ ...fonts, hash: sheets?.hash }, { ...sheets, path: "Models\\Fonts.txd" }] });

    expect(restored.cache.files.size).toBe(0);
    expect(restored.problems.map(problem => [problem.code, problem.path])).toEqual([[EGameProblemCode.DAMAGED_STORE, "data/fonts.dat"], [EGameProblemCode.DAMAGED_STORE, "Models\\Fonts.txd"]]);
  });

  it("should take nothing from an entry but what a file is made of", async () => {
    const { version, files } = storeGameCache(await readGame());
    const restored = restoreGameCache({ version, files: files.map(file => ({ ...file, extra: true })), more: 1 });

    expect(Array.from(restored.cache.files.values())).toEqual(files);
  });

  it("should read back an empty store as nothing, with no problem", () => {
    const restored = restoreGameCache(storeGameCache(EMPTY_GAME_CACHE));

    expect(restored.problems).toEqual([]);
    expect(restored.cache).toEqual(EMPTY_GAME_CACHE);
  });
});

describe("refreshGameCache", () => {
  it("should change nothing when the folder holds every file as it was kept", async () => {
    const cache = await readGame();
    const reads: Array<string> = [];
    const refreshed = await refreshGameCache(cache, buildGame({}, reads));

    expect(refreshed.cache).toBe(cache);
    expect(refreshed.changed).toEqual([]);
    expect(refreshed.problems).toEqual([]);
    expect(reads).toEqual(Object.keys(FILES));
  });

  it("should take the new bytes of a file the folder holds with other bytes, and forget what was decoded from the old", async () => {
    const cache = await readGame();
    const hud = buildDictionary([buildTexture({ name: "radardisc", level: buildDxt3Block(9) })]);
    const refreshed = await refreshGameCache(cache, buildGame({ "models/hud.txd": hud }));

    expect(hud.length).toBe(FILES["models/hud.txd"]?.length);
    expect(refreshed.changed).toEqual(["models/hud.txd"]);
    expect(refreshed.cache.files.get("models/hud.txd")).toEqual({ path: "models/hud.txd", size: hud.length, hash: hashBytes(hud), bytes: hud });
    expect(refreshed.cache.pictures.has("models/hud.txd")).toBe(false);
    expect(refreshed.cache.dictionaries.has("models/hud.txd")).toBe(false);
    expect(refreshed.cache.pictures.get("models/pcbtns.txd")).toBe(cache.pictures.get("models/pcbtns.txd"));
    expect(refreshed.cache.dictionaries.get("models/pcbtns.txd")).toBe(cache.dictionaries.get("models/pcbtns.txd"));
    expect(refreshed.cache.sheets).toBe(cache.sheets);
    expect(refreshed.cache.files.get("data/fonts.dat")).toBe(cache.files.get("data/fonts.dat"));
    expect(cache.pictures.has("models/hud.txd")).toBe(true);
    expect(cache.dictionaries.has("models/hud.txd")).toBe(true);
  });

  it("should give the picture of the new file once it was refreshed, with no folder", async () => {
    const hud = buildDictionary([buildTexture({ name: "radardisc", level: buildDxt3Block(9) })]);
    const refreshed = await refreshGameCache(await readGame(), buildGame({ "models/hud.txd": hud }));
    const loaded = await loadTextures(null, LIST, refreshed.cache);

    expect(loaded.problems).toEqual([]);
    expect(loaded.textures.sprites.get("hud:radardisc")?.pixels[3]).toBe(153);
  });

  it("should forget the sheets when the dictionary of the fonts has changed, and no other time", async () => {
    const cache = await readGame();
    const fonts = buildDictionary([buildTexture({ name: "font1", level: buildDxt3Block(3) }), buildTexture({ name: "font2" }), buildTexture({ name: "more" })]);
    const refreshed = await refreshGameCache(cache, buildGame({ "models/fonts.txd": fonts, "models/pcbtns.txd": buildDictionary([buildTexture({ name: "up" })]) }));

    expect(refreshed.changed).toEqual(["models/fonts.txd", "models/pcbtns.txd"]);
    expect(refreshed.cache.sheets.size).toBe(0);
    expect(cache.sheets.size).toBe(1);
    expect((await loadTextures(null, LIST, refreshed.cache)).textures.sheets.get(EFontSheet.FONT1)?.alpha[0]).toBe(51);
  });

  it("should keep a file as it was kept when the folder does not have it", async () => {
    const cache = await readGame();
    const reads: Array<string> = [];
    const refreshed = await refreshGameCache(cache, findGameFolder([buildFile("models/hud.txd", FILES["models/hud.txd"], reads), buildFile("models/gta3.img", [1], reads)]));

    expect(refreshed.cache).toBe(cache);
    expect(refreshed.changed).toEqual([]);
    expect(refreshed.problems).toEqual([]);
    expect(reads).toEqual(["models/hud.txd"]);
  });

  it("should keep a file as it was kept when the one of the folder cannot be read, and give a problem", async () => {
    const cache = await readGame();
    const folder = findGameFolder([{ path: "models/hud.txd", size: 3, read: async () => Promise.reject(new Error("Locked.")) }, buildFile("data/fonts.dat", [1, 2, 3])]);
    const refreshed = await refreshGameCache(cache, folder);

    expect(refreshed.changed).toEqual(["data/fonts.dat"]);
    expect(refreshed.cache.files.get("models/hud.txd")).toBe(cache.files.get("models/hud.txd"));
    expect(refreshed.cache.pictures.get("models/hud.txd")).toBe(cache.pictures.get("models/hud.txd"));
    expect(refreshed.problems).toEqual([{ code: EGameProblemCode.UNREADABLE_FILE, path: "models/hud.txd", message: "models/hud.txd could not be read. Locked." }]);
  });

  it("should have nothing to hold against the folder when nothing was kept", async () => {
    const reads: Array<string> = [];
    const refreshed = await refreshGameCache(EMPTY_GAME_CACHE, buildGame({}, reads));

    expect(refreshed).toEqual({ cache: EMPTY_GAME_CACHE, changed: [], problems: [] });
    expect(reads).toEqual([]);
  });
});
