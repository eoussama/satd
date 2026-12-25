import type { ITextureDictionary } from "@satd/assets";

import { decodeTexture, ETextureFormat, parseTextureDictionary } from "@satd/assets";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { decodeNamedTexture, loadDictionary } from "../../src/helpers/dictionary.helper.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { buildDictionary, buildDxt1Block, buildDxt3Block, buildTexture } from "../builders/dictionary.builder.ts";
import { buildFile } from "../builders/file.builder.ts";



/**
 * @description
 * A small library: two textures of one name, a red one before a blue one, one whose level is cut short,
 * and one in a format only a graphics card can read
 */
const LIBRARY = buildDictionary([
  buildTexture({ name: "Logo", level: buildDxt3Block(15, 0xF800) }),
  buildTexture({ name: "LOGO", level: buildDxt3Block(15, 0x001F) }),
  buildTexture({ name: "torn", level: [0x33, 0x33, 0x33] }),
  buildTexture({ name: "other", d3dFormat: 0x32495441 }),
]);

/**
 * @description
 * Read the test library
 *
 * @returns The dictionary
 */
function parse(): ITextureDictionary {
  return parseTextureDictionary(LIBRARY)[1] ?? { textures: [] };
}

describe("loadDictionary", () => {
  it("should read a texture dictionary of the game's folder, with its textures as the file stores them", async () => {
    const loaded = await loadDictionary(findGameFolder([buildFile("models/txd/LD_TEST.txd", LIBRARY)]), "models/txd/ld_test.txd");

    expect(loaded.dictionary?.textures.map(texture => texture.name)).toEqual(["Logo", "LOGO", "torn", "other"]);
    expect(loaded.problems).toEqual([]);
    expect(Array.from(loaded.cache.files.keys())).toEqual(["models/txd/ld_test.txd"]);
  });

  it("should read the file and its headers once, and take the dictionary from what was read after that", async () => {
    const reads: Array<string> = [];
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY, reads)]);
    const first = await loadDictionary(folder, "models/hud.txd");
    const second = await loadDictionary(folder, "MODELS\\HUD.TXD", first.cache);
    const third = await loadDictionary(null, "models/hud.txd", first.cache);

    expect(reads).toEqual(["models/hud.txd"]);
    expect(first.cache.dictionaries.get("models/hud.txd")).toBe(first.dictionary);
    expect(second.dictionary).toBe(first.dictionary);
    expect(third.dictionary).toBe(first.dictionary);
    expect(second.cache).toBe(first.cache);
    expect(EMPTY_GAME_CACHE.dictionaries.size).toBe(0);
  });

  it("should read the headers again of a file that was kept without them", async () => {
    const first = await loadDictionary(findGameFolder([buildFile("models/hud.txd", LIBRARY)]), "models/hud.txd");
    const second = await loadDictionary(null, "models/hud.txd", { ...first.cache, dictionaries: new Map() });

    expect(second.dictionary).toEqual(first.dictionary);
    expect(second.dictionary).not.toBe(first.dictionary);
    expect(second.cache.dictionaries.size).toBe(1);
  });

  it("should give the textures of a dictionary as views on the bytes of the file that was kept", async () => {
    const loaded = await loadDictionary(findGameFolder([buildFile("models/hud.txd", LIBRARY)]), "models/hud.txd");

    expect(loaded.dictionary?.textures[0]?.levels[0]?.data.buffer).toBe(loaded.cache.files.get("models/hud.txd")?.bytes.buffer);
  });

  it("should give the problem of a file that is not there, and no dictionary", async () => {
    const loaded = await loadDictionary(findGameFolder([buildFile("models/fonts.txd")]), "models/txd/LD_NONE.txd");

    expect(loaded.dictionary).toBeNull();
    expect(loaded.cache).toBe(EMPTY_GAME_CACHE);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "models/txd/LD_NONE.txd", message: "models/txd/LD_NONE.txd is not in the game folder." }]);
  });

  it("should give a problem and no dictionary for a file that is no texture dictionary, and keep the file", async () => {
    const loaded = await loadDictionary(findGameFolder([buildFile("models/hud.txd", [1, 2, 3])]), "models/hud.txd");

    expect(loaded.dictionary).toBeNull();
    expect(loaded.cache.files.has("models/hud.txd")).toBe(true);
    expect(loaded.cache.dictionaries.size).toBe(0);
    expect(loaded.problems).toEqual([{
      code: EGameProblemCode.INVALID_DICTIONARY,
      path: "models/hud.txd",
      message: "models/hud.txd is not a texture dictionary the game reads. The file is not a texture dictionary: it is 3 bytes long, too short to hold one, at byte 0.",
    }]);
  });

  it("should give no dictionary for a file that holds a texture the game cannot read", async () => {
    const bytes = buildDictionary([buildTexture({ name: "fine" }), buildTexture({ name: "none", width: 0 })]);
    const loaded = await loadDictionary(findGameFolder([buildFile("models/hud.txd", bytes)]), "models/hud.txd");

    expect(loaded.dictionary).toBeNull();
    expect(loaded.problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_DICTIONARY]);
  });

  it("should give no dictionary for a file with a texture in a format the game refuses, though the others can be read", async () => {
    const unflagged = buildTexture({ name: "hmost", flags: 0x00 });
    const mismatched = buildTexture({ name: "plain", rasterFormat: 0x0500, d3dFormat: 22, flags: 0x00, level: new Uint8Array(64) });
    const cube = buildTexture({ name: "sky", rasterFormat: 0x0500, d3dFormat: 21, flags: 0x02, level: new Uint8Array(64) });
    const palette = buildTexture({ name: "old", rasterFormat: 0x4500 });
    const reasons = [
      [unflagged, "Texture 1 (\"hmost\") is not flagged as compressed, and its Direct3D format is 0x33545844 where its raster format, 0x300, goes with 0x1A, at byte 268"],
      [mismatched, "Texture 1 (\"plain\") is not flagged as compressed, and its Direct3D format is 0x16 where its raster format, 0x500, goes with 0x15, at byte 268"],
      [cube, "Texture 1 (\"sky\") is a cube map that is not flagged as compressed, which the game refuses, at byte 268"],
      [palette, "Texture 1 (\"old\") has the raster format 0x4500, which the game makes no texture of, at byte 268"],
    ] as const;

    for (const [texture, reason] of reasons) {
      const bytes = buildDictionary([buildTexture({ name: "fine" }), texture, buildTexture({ name: "last" })]);
      const loaded = await loadDictionary(findGameFolder([buildFile("models/txd/kerchief.txd", bytes)]), "models/txd/kerchief.txd");

      expect(loaded.dictionary).toBeNull();
      expect(loaded.cache.files.has("models/txd/kerchief.txd")).toBe(true);
      expect(loaded.cache.dictionaries.size).toBe(0);
      expect(loaded.problems).toEqual([{
        code: EGameProblemCode.INVALID_DICTIONARY,
        path: "models/txd/kerchief.txd",
        message: `models/txd/kerchief.txd is not a texture dictionary the game reads. ${reason}.`,
      }]);
    }
  });

  it("should read a dictionary with a texture in a format only a graphics card can tell of, compressed or not", async () => {
    const other = buildTexture({ name: "other", d3dFormat: 0x32495441 });
    const gray = buildTexture({ name: "gray", rasterFormat: 0x0000, d3dFormat: 51, flags: 0x00 });
    const bytes = buildDictionary([buildTexture({ name: "fine" }), other, gray, buildTexture({ name: "last" })]);
    const loaded = await loadDictionary(findGameFolder([buildFile("models/hud.txd", bytes)]), "models/hud.txd");

    expect(loaded.problems).toEqual([]);
    expect(loaded.dictionary?.textures.map(texture => texture.format)).toEqual([ETextureFormat.DXT3, null, null, ETextureFormat.DXT3]);
  });
});

describe("decodeNamedTexture", () => {
  it("should decode the texture of a name with the decoder it is given", () => {
    const decoded = decodeNamedTexture(parse(), "models/hud.txd", "LOGO", decodeTexture);

    expect(decoded.problems).toEqual([]);
    expect(decoded.value?.width).toBe(4);
    expect(decoded.value?.pixels.subarray(0, 4)).toEqual(Uint8Array.from([0, 0, 255, 255]));
  });

  it("should find a texture without regard to the case of its name, and take the last of a name", () => {
    for (const name of ["logo", "Logo", "lOgO"]) {
      expect(decodeNamedTexture(parse(), "models/hud.txd", name, decodeTexture).value?.pixels.subarray(0, 4)).toEqual(Uint8Array.from([0, 0, 255, 255]));
    }
  });

  it("should give what the decoder makes of the texture, whatever that is", () => {
    expect(decodeNamedTexture(parse(), "models/hud.txd", "logo", texture => [null, texture.name])).toEqual({ value: "LOGO", problems: [] });
  });

  it("should give a problem and nothing for a texture the dictionary does not have", () => {
    expect(decodeNamedTexture(parse(), "models/hud.txd", "radardisc", decodeTexture)).toEqual({
      value: null,
      problems: [{ code: EGameProblemCode.MISSING_TEXTURE, path: "models/hud.txd", message: "models/hud.txd has no texture named radardisc." }],
    });
  });

  it("should give a problem and nothing for a texture that cannot be decoded", () => {
    expect(decodeNamedTexture(parse(), "models/txd/ld_test.txd", "other", decodeTexture)).toEqual({
      value: null,
      problems: [{
        code: EGameProblemCode.INVALID_TEXTURE,
        path: "models/txd/ld_test.txd",
        message: "models/txd/ld_test.txd: Level 0 of texture \"other\" cannot be decoded. Its header names no layout that is decoded here: raster format 0x300, Direct3D format 0x32495441, flagged as compressed.",
      }],
    });
  });

  it("should decode a texture whose level is cut short as far as it goes, as the game shows it, with no problem", () => {
    const decoded = decodeNamedTexture(parse(), "models/txd/ld_test.txd", "torn", decodeTexture);

    expect(decoded.problems).toEqual([]);
    expect(Array.from(decoded.value?.pixels.filter((_, index) => index % 4 === 3) ?? [])).toEqual([51, 51, 51, 51, 51, 51, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it("should decode a texture whose file holds no level as the blank one the game shows, with no problem", () => {
    const [, dictionary] = parseTextureDictionary(buildDictionary([buildTexture({ name: "empty", levelCount: 0 })]));
    const decoded = decodeNamedTexture(dictionary ?? { textures: [] }, "models/txd/ld_test.txd", "empty", decodeTexture);

    expect(dictionary?.textures[0]?.levels).toEqual([]);
    expect(decoded.problems).toEqual([]);
    expect(decoded.value).toEqual({ width: 4, height: 4, pixels: new Uint8Array(64) });
  });

  it("should decode a texture of another layout than the test library has", () => {
    const [, dictionary] = parseTextureDictionary(buildDictionary([buildTexture({ name: "white", rasterFormat: 0x0200, d3dFormat: 0x31545844, flags: 0x08, level: buildDxt1Block(0xFFFF) })]));

    expect(decodeNamedTexture(dictionary ?? { textures: [] }, "models/txd/ld_spac.txd", "white", decodeTexture).value?.pixels).toEqual(new Uint8Array(64).fill(255));
  });
});
