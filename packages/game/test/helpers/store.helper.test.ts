import type { IDisplayList } from "@satd/layout";

import type { IGameCache } from "../../src/types/game-cache.type.ts";
import type { IGameFolder } from "../../src/types/game-folder.type.ts";

import { EFontSheet, getGlyphQuad } from "@satd/fonts";
import { EButton, ECommandKind } from "@satd/layout";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { GAME_STORE_VERSION } from "../../src/consts/store.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { addCustomModel } from "../../src/helpers/custom.helper.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { loadFontData } from "../../src/helpers/font.helper.ts";
import { hashBytes } from "../../src/helpers/hash.helper.ts";
import { loadPreview, loadPreviews } from "../../src/helpers/preview.helper.ts";
import { loadTextures } from "../../src/helpers/screen.helper.ts";
import { refreshGameCache, restoreGameCache, storeGameCache, trimGameCache } from "../../src/helpers/store.helper.ts";
import { buildList, buildPreview } from "../builders/command.builder.ts";
import { buildDictionary, buildDxt3Block, buildTexture } from "../builders/dictionary.builder.ts";
import { buildFile } from "../builders/file.builder.ts";
import { buildFontData, TEST_FONT_DATA } from "../builders/font-data.builder.ts";
import { buildGame as buildModelGame, buildTextures, GAME_FILES } from "../builders/game.builder.ts";
import { buildCollision, buildModel } from "../builders/model.builder.ts";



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

describe("the files of the previews that are kept", () => {
  const previews = [400, 7, 1500, 19000].map(model => buildPreview(model));
  const archive = GAME_FILES["models/gta3.img"] as Readonly<Record<string, Uint8Array>>;

  it("should open the same previews on a later visit with no folder", async () => {
    const first = await loadPreviews(buildModelGame(), previews);
    const { cache, problems } = restoreGameCache(clone(storeGameCache(first.cache)));
    const second = await loadPreviews(null, previews, cache);

    expect(problems).toEqual([]);
    expect(second.problems).toEqual([]);
    expect(second.previews).toEqual(first.previews);
  });

  it("should open the same previews from a folder made of them, which reads each file when it is needed", async () => {
    const reads: Array<string> = [];
    const first = await loadPreviews(buildModelGame(), previews);
    const folder = findGameFolder(storeGameCache(first.cache).files.map(({ path, size, bytes }) => ({
      path,
      size,
      read: async () => {
        reads.push(path);

        return Promise.resolve(bytes);
      },
    })));
    const second = await loadPreview(folder, buildPreview(1500));
    const count = reads.length;
    const third = await loadPreviews(folder, previews, second.cache);

    expect(reads.slice(0, count)).toEqual(expect.arrayContaining(["models/gta3.img/crate.dff", "models/gta3.img/bounds-of-every-model.col"]));
    expect(reads.slice(0, count)).not.toContain("models/gta3.img/sailor.dff");
    expect(new Set(reads).size).toBe(reads.length);
    expect(third.previews).toEqual(first.previews);
    expect(third.problems).toEqual([]);
  });

  it("should say of the bounds of an archive that such a folder cannot read", async () => {
    const { cache } = await loadPreviews(buildModelGame(), previews);
    const folder = findGameFolder(storeGameCache(cache).files.map(({ path, size, bytes }) => ({ path, size, read: async () => path.endsWith(".col") ? Promise.reject(new Error("Gone.")) : bytes })));

    expect((await loadPreview(folder, buildPreview(1500))).problems.map(problem => [problem.code, problem.path])).toContainEqual([EGameProblemCode.UNREADABLE_FILE, "models/gta3.img/bounds-of-every-model.col"]);
  });

  it("should be the files of the models alone, and what every preview goes by", async () => {
    const { cache } = await loadPreviews(buildModelGame(), previews);

    expect(storeGameCache(cache).files.map(file => file.path).sort()).toEqual([
      "anim/ped.ifp",
      "data/animgrp.dat",
      "data/carcols.dat",
      "data/default.dat",
      "data/default.ide",
      "data/gta.dat",
      "data/handling.cfg",
      "data/maps/town.ide",
      "data/peds.ide",
      "data/vehicles.ide",
      "models/generic/vehicle.txd",
      "models/gta3.img/bounds-of-every-model.col",
      "models/gta3.img/crate.dff",
      "models/gta3.img/crates.txd",
      "models/gta3.img/sailor.dff",
      "models/gta3.img/sailor.txd",
      "models/gta3.img/wagon.dff",
      "models/gta3.img/wagon.txd",
      "models/gta3.img/woods.txd",
      "models/gta_int.img/bounds-of-every-model.col",
      "samp/samp.ide",
      "samp/samp.img/candle.dff",
      "samp/samp.img/candles.txd",
      "samp/sampcol.img/bounds-of-every-model.col",
    ]);
  });

  it("should be let go of for the models no preview is of any more, and for no others", async () => {
    const files = { model: buildModel(), dictionary: buildTextures("logo") };
    const folder = buildModelGame({ "models/hud.txd": buildTextures("fist") });
    const { cache } = await loadPreviews(folder, [...previews, buildPreview(-2000)], addCustomModel({ model: -2000, base: 1500 }, files, EMPTY_GAME_CACHE).cache);
    const trimmed = await trimGameCache(folder, [buildList(buildPreview(1500)), buildList(buildPreview(320))], cache);
    const gone = Array.from(cache.files.keys()).filter(place => !trimmed.cache.files.has(place));

    expect(gone.sort()).toEqual(["models/gta3.img/sailor.dff", "models/gta3.img/sailor.txd", "models/gta3.img/wagon.dff", "models/gta3.img/wagon.txd", "samp/samp.img/candle.dff", "samp/samp.img/candles.txd"]);
    expect(Array.from(trimmed.cache.dictionaries.keys())).toEqual(Array.from(cache.dictionaries.keys()).filter(place => !gone.includes(place)));
    expect(trimmed.problems).toEqual([]);
    expect((await loadPreviews(null, [buildPreview(1500)], { ...EMPTY_GAME_CACHE, files: trimmed.cache.files })).problems).toEqual([]);
  });

  it("should be read again for a model that is shown again after it was let go of, so that they are stored with it", async () => {
    const folder = buildModelGame();
    const crate = buildPreview(1500);
    const both = [crate, buildPreview(7)];
    const { cache } = await loadPreviews(folder, both);
    const trimmed = await trimGameCache(folder, [buildList(crate)], cache);
    const again = await loadPreviews(folder, both, trimmed.cache);
    const kept = await trimGameCache(folder, [buildList(...both)], again.cache);
    const later = await loadPreviews(null, both, restoreGameCache(clone(storeGameCache(kept.cache))).cache);

    expect(Array.from(trimmed.cache.models.models.keys())).toEqual([1500]);
    expect(kept.cache.files.has("models/gta3.img/sailor.dff")).toBe(true);
    expect(later.previews).toEqual(again.previews);
    expect(later.problems).toEqual([]);
  });

  it("should keep the dictionary of a model that a sprite names", async () => {
    const icon = LIST.commands.filter(command => command.kind === ECommandKind.SPRITE).map(command => ({ ...command, name: { ...command.name, library: "blades", texture: "steel", dictionary: "blades" } }));
    const folder = buildModelGame();
    const { cache } = await loadTextures(folder, buildList(...icon, buildPreview(335)));

    for (const [list, kept] of [[buildList(...icon), true], [buildList(), false]] as const) {
      const trimmed = await trimGameCache(folder, [list], cache);

      expect(trimmed.cache.files.has("models/gta3.img/blades.txd")).toBe(kept);
      expect(trimmed.cache.pictures.has("models/gta3.img/blades.txd")).toBe(kept);
      expect(trimmed.cache.files.has("models/gta3.img/blade.dff")).toBe(false);
    }
  });

  it("should be held against the archives of the folder, and leave what was made of them when nothing changed", async () => {
    const folder = buildModelGame();
    const kept = await loadPreviews(null, previews, { ...EMPTY_GAME_CACHE, files: (await loadPreviews(folder, previews)).cache.files });
    const refreshed = await refreshGameCache(kept.cache, folder);

    expect(refreshed.changed).toEqual([]);
    expect(refreshed.problems).toEqual([]);
    expect(refreshed.cache.files).toBe(kept.cache.files);
    expect(refreshed.cache.models.folder).toBe(folder);
    expect(refreshed.cache.models.previews).toEqual(kept.cache.models.previews);
    expect(refreshed.cache.models.archives.size).toBeGreaterThan(0);
  });

  it("should give way to what the archives now hold, and take what was made of them along", async () => {
    const { cache } = await loadPreviews(buildModelGame(), previews);
    const folder = buildModelGame({ "models/gta3.img": { ...archive, "crate.dff": buildModel({ color: [1, 2, 3, 255] }), "woods.txd": buildTextures("wood"), "town.col": buildCollision({ name: "crate", modelId: 1500, radius: 9 }) } });
    const refreshed = await refreshGameCache(cache, folder);
    const { cache: read } = await loadPreview(folder, buildPreview(1500), refreshed.cache);

    expect(Array.from(refreshed.changed).sort()).toEqual(["models/gta3.img/bounds-of-every-model.col", "models/gta3.img/crate.dff", "models/gta3.img/woods.txd"]);
    expect(refreshed.cache.models.models.size).toBe(0);
    expect(refreshed.cache.dictionaries.has("models/gta3.img/woods.txd")).toBe(false);
    expect(refreshed.cache.dictionaries.has("models/gta3.img/crates.txd")).toBe(true);
    expect(read.models.models.get(1500)?.source?.bounds?.radius).toBe(9);
  });

  it("should keep the bounds they were kept with when a collision file of the folder cannot be read, and say so", async () => {
    const { cache } = await loadPreviews(buildModelGame(), previews);
    const folder = buildModelGame();
    const files = new Map(Array.from(folder.files, ([place, file]) => [place, { ...file, read: async (offset = 0, length = file.size - offset) => length === 10_240 ? Promise.reject(new Error("Gone")) : file.read(offset, length) }]));
    const refreshed = await refreshGameCache(cache, { ...folder, files });

    expect(refreshed.changed).toEqual([]);
    expect(refreshed.cache.files).toBe(cache.files);
    expect(refreshed.problems.map(problem => [problem.code, problem.path])).toEqual([[EGameProblemCode.UNREADABLE_FILE, "models/gta3.img"]]);
  });

  it("should follow a file to the archive that now comes first with it", async () => {
    const { cache } = await loadPreviews(buildModelGame(), previews);
    const refreshed = await refreshGameCache(cache, buildModelGame({ "SAMP/CUSTOM.img": { "Crate.dff": buildModel() } }));

    expect(refreshed.changed).toEqual(["samp/custom.img/crate.dff"]);
    expect(refreshed.cache.files.has("models/gta3.img/crate.dff")).toBe(false);
  });

  it("should stay as they were kept when the folder does not have their archive, or the archive does not have them", async () => {
    const { cache } = await loadPreviews(buildModelGame(), previews);
    const without = await refreshGameCache(cache, buildModelGame({ "models/gta3.img": null }));
    const { "crate.dff": _, ...others } = archive;
    const lacking = await refreshGameCache(cache, buildModelGame({ "models/gta3.img": others }));

    expect(without.changed).toEqual([]);
    expect(without.cache.files).toBe(cache.files);
    expect(lacking.cache.files.has("models/gta3.img/crate.dff")).toBe(true);
    expect(lacking.problems.map(problem => problem.code)).toEqual([EGameProblemCode.MISSING_FILE]);
  });

  it("should be left alone when one has a name no file of an archive has", async () => {
    const { cache } = await loadPreviews(buildModelGame(), previews);
    const odd = { path: "models/gta3.img/odd.xyz", size: 1, hash: hashBytes(new Uint8Array(1)), bytes: new Uint8Array(1) };
    const refreshed = await refreshGameCache({ ...cache, files: new Map(cache.files).set(odd.path, odd) }, buildModelGame());

    expect(refreshed.changed).toEqual([]);
    expect(refreshed.problems).toEqual([]);
  });
});
