import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { addCustomModel } from "../../src/helpers/custom.helper.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { loadLibrary, loadPicture, loadSprite } from "../../src/helpers/picture.helper.ts";
import { buildDictionary, buildDxt1Block, buildDxt3Block, buildTexture } from "../builders/dictionary.builder.ts";
import { buildFile } from "../builders/file.builder.ts";
import { buildTextures } from "../builders/game.builder.ts";
import { buildModel } from "../builders/model.builder.ts";



/**
 * @description
 * The DXT1 format, as the header of a texture names it
 */
const DXT1 = 0x31545844;

/**
 * @description
 * A small library with a texture of each kind the alpha of a sprite is told apart by:
 * compressed ones with and without the flag of the header, and ones that are not compressed, whose pixel format decides
 */
const LIBRARY = buildDictionary([
  buildTexture({ name: "white", rasterFormat: 0x0200, d3dFormat: DXT1, flags: 0x08, level: buildDxt1Block(0xFFFF) }),
  buildTexture({ name: "Cutout", rasterFormat: 0x0100, d3dFormat: DXT1, flags: 0x09, level: buildDxt1Block(0xF800) }),
  buildTexture({ name: "glass", level: buildDxt3Block(8, 0x07E0) }),
  buildTexture({ name: "flagless", rasterFormat: 0x0500, d3dFormat: 21, width: 2, height: 1, flags: 0x00, level: [1, 2, 3, 4, 5, 6, 7, 8] }),
  buildTexture({ name: "flagged", rasterFormat: 0x0600, d3dFormat: 22, width: 1, height: 1, flags: 0x01, level: [9, 8, 7, 6] }),
  buildTexture({ name: "torn", level: [1, 2, 3] }),
  buildTexture({ name: "big", rasterFormat: 0x8300, width: 8, height: 4, level: [...buildDxt3Block(1), ...buildDxt3Block(2)], mips: [buildDxt3Block(9), buildDxt3Block(9)] }),
  buildTexture({ name: "twice", level: buildDxt3Block(15, 0xF800) }),
  buildTexture({ name: "TWICE", width: 8, level: [...buildDxt3Block(15, 0x001F), ...buildDxt3Block(15, 0x001F)] }),
  buildTexture({ name: "\u0080\u00E9t\u00E9" }),
]);

describe("loadPicture", () => {
  it("should decode a texture of a dictionary to red, green, blue and alpha", async () => {
    const loaded = await loadPicture(findGameFolder([buildFile("Game/models/txd/LD_TEST.txd", LIBRARY)]), "models/txd/LD_TEST.txd", "glass");

    expect(loaded.picture).toEqual({ width: 4, height: 4, pixels: Uint8Array.from({ length: 64 }, (_, index) => [0, 255, 0, 136][index % 4] ?? 0), hasAlpha: true });
    expect(loaded.problems).toEqual([]);
  });

  it("should decode the largest level of a texture that has smaller ones", async () => {
    const { picture } = await loadPicture(findGameFolder([buildFile("models/hud.txd", LIBRARY)]), "models/hud.txd", "big");

    expect([picture?.width, picture?.height]).toEqual([8, 4]);
    expect(Array.from(picture?.pixels ?? []).filter((_, index) => index % 4 === 3).slice(0, 8)).toEqual([17, 17, 17, 17, 34, 34, 34, 34]);
  });

  it("should take the flag of the header for the alpha of a compressed texture", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY)]);

    expect((await loadPicture(folder, "models/hud.txd", "white")).picture?.hasAlpha).toBe(false);
    expect((await loadPicture(folder, "models/hud.txd", "cutout")).picture?.hasAlpha).toBe(true);
  });

  it("should take the pixel format for the alpha of a texture that is not compressed, whatever its header says", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY)]);
    const flagless = await loadPicture(folder, "models/hud.txd", "flagless");
    const flagged = await loadPicture(folder, "models/hud.txd", "flagged");

    expect(flagless.picture).toEqual({ width: 2, height: 1, pixels: Uint8Array.from([3, 2, 1, 4, 7, 6, 5, 8]), hasAlpha: true });
    expect(flagged.picture).toEqual({ width: 1, height: 1, pixels: Uint8Array.from([7, 8, 9, 255]), hasAlpha: false });
  });

  it("should find a texture without regard to the case of its name, and take the last of a name", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY)]);

    for (const name of ["twice", "TWICE", "Twice"]) {
      const { picture } = await loadPicture(folder, "models/hud.txd", name);

      expect(picture?.width).toBe(8);
      expect(picture?.pixels.subarray(0, 4)).toEqual(Uint8Array.from([0, 0, 255, 255]));
    }
  });

  it("should give the same picture again without decoding it again, however its name is written", async () => {
    const reads: Array<string> = [];
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY, reads)]);
    const first = await loadPicture(folder, "models/hud.txd", "Cutout");
    const second = await loadPicture(folder, "MODELS/HUD.TXD", "CUTOUT", first.cache);
    const third = await loadPicture(null, "models/hud.txd", "cutout", second.cache);

    expect(reads).toEqual(["models/hud.txd"]);
    expect(second.picture).toBe(first.picture);
    expect(third.picture).toBe(first.picture);
    expect(second.cache).toBe(first.cache);
    expect(third.cache).toBe(first.cache);
  });

  it("should keep the pictures of each dictionary apart, and add to those it was given without changing them", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY), buildFile("models/txd/ld_test.txd", LIBRARY)]);
    const first = await loadPicture(folder, "models/hud.txd", "white");
    const second = await loadPicture(folder, "models/hud.txd", "glass", first.cache);
    const third = await loadPicture(folder, "models/txd/ld_test.txd", "white", second.cache);

    expect(Array.from(first.cache.pictures, ([place, pictures]) => [place, Array.from(pictures.keys())])).toEqual([["models/hud.txd", ["WHITE"]]]);
    expect(Array.from(third.cache.pictures, ([place, pictures]) => [place, Array.from(pictures.keys())])).toEqual([
      ["models/hud.txd", ["WHITE", "GLASS"]],
      ["models/txd/ld_test.txd", ["WHITE"]],
    ]);
    expect(third.picture).not.toBe(first.picture);
    expect(third.cache.pictures.get("models/hud.txd")?.get("WHITE")).toBe(first.picture);
    expect(EMPTY_GAME_CACHE.pictures.size).toBe(0);
  });

  it("should fold the case of the letters a to z alone", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY)]);

    expect((await loadPicture(folder, "models/hud.txd", "\u0080\u00E9T\u00E9")).picture).not.toBeNull();
    expect((await loadPicture(folder, "models/hud.txd", "\u0080\u00C9t\u00E9")).problems.map(problem => problem.code)).toEqual([EGameProblemCode.MISSING_TEXTURE]);
  });

  it("should not take a picture that was decoded for one whose name differs in the case of another letter", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY)]);
    const first = await loadPicture(folder, "models/hud.txd", "\u0080\u00E9t\u00E9");
    const second = await loadPicture(folder, "models/hud.txd", "\u0080\u00C9t\u00E9", first.cache);

    expect(first.picture).not.toBeNull();
    expect(second.picture).toBeNull();
    expect(second.problems.map(problem => problem.code)).toEqual([EGameProblemCode.MISSING_TEXTURE]);
  });

  it("should give a problem and no picture for a dictionary that is not there", async () => {
    const loaded = await loadPicture(findGameFolder([buildFile("models/hud.txd", LIBRARY)]), "models/txd/LD_NONE.txd", "white");

    expect(loaded.picture).toBeNull();
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "models/txd/LD_NONE.txd", message: "models/txd/LD_NONE.txd is not in the game folder." }]);
  });

  it("should give a problem and no picture for a file that is no texture dictionary", async () => {
    const loaded = await loadPicture(findGameFolder([buildFile("models/hud.txd", [0, 1, 2])]), "models/hud.txd", "white");

    expect(loaded.picture).toBeNull();
    expect(loaded.cache.files.has("models/hud.txd")).toBe(true);
    expect(loaded.problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_DICTIONARY]);
  });

  it("should give a problem and no picture for a texture the dictionary does not have", async () => {
    const loaded = await loadPicture(findGameFolder([buildFile("models/hud.txd", LIBRARY)]), "models/hud.txd", "radardisc");

    expect(loaded.picture).toBeNull();
    expect(loaded.cache.pictures.size).toBe(0);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_TEXTURE, path: "models/hud.txd", message: "models/hud.txd has no texture named radardisc." }]);
  });

  it("should give a problem and no picture for a texture that cannot be decoded", async () => {
    const bytes = buildDictionary([buildTexture({ name: "card", d3dFormat: 0x32495441 })]);
    const loaded = await loadPicture(findGameFolder([buildFile("models/hud.txd", bytes)]), "models/hud.txd", "card");

    expect(loaded.picture).toBeNull();
    expect(loaded.cache.pictures.size).toBe(0);
    expect(loaded.problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_TEXTURE]);
  });

  it("should give the picture the game shows of a texture whose level is cut short, and of one whose file holds no level, with no problem", async () => {
    const bytes = buildDictionary([buildTexture({ name: "blank", levelCount: 0 })]);
    const torn = await loadPicture(findGameFolder([buildFile("models/hud.txd", LIBRARY)]), "models/hud.txd", "torn");
    const blank = await loadPicture(findGameFolder([buildFile("models/txd/ld_none.txd", bytes)]), "models/txd/ld_none.txd", "blank");

    expect(torn.problems).toEqual([]);
    expect([torn.picture?.width, torn.picture?.height]).toEqual([4, 4]);
    expect(blank.problems).toEqual([]);
    expect([blank.picture?.width, blank.picture?.height, blank.picture?.hasAlpha]).toEqual([4, 4, true]);
    expect(blank.picture?.pixels).toEqual(new Uint8Array(64));
  });
});

describe("loadSprite", () => {
  it("should read the texture a sprite names from the file the client reads its library from", async () => {
    const folder = findGameFolder([
      buildFile("GTA/models/hud.txd", buildDictionary([buildTexture({ name: "radardisc", level: buildDxt3Block(1) })])),
      buildFile("GTA/models/txd/ld_spac.txd", buildDictionary([buildTexture({ name: "white", level: buildDxt3Block(2) })])),
      buildFile("GTA/SAMP/samaps.txd", buildDictionary([buildTexture({ name: "map", level: buildDxt3Block(3) })])),
      buildFile("GTA/SAMP/vehicles128.txd", buildDictionary([buildTexture({ name: "400", level: buildDxt3Block(4) })])),
      buildFile("GTA/models/particle.txd", buildDictionary([buildTexture({ name: "cloud", level: buildDxt3Block(5) })])),
    ]);

    expect((await loadSprite(folder, "hud", "radardisc")).picture?.pixels[3]).toBe(17);
    expect((await loadSprite(folder, "HUD", "RadarDisc")).picture?.pixels[3]).toBe(17);
    expect((await loadSprite(folder, "LD_SPAC", "white")).picture?.pixels[3]).toBe(34);
    expect((await loadSprite(folder, "samaps", "map")).picture?.pixels[3]).toBe(51);
    expect((await loadSprite(folder, "vehicleprev", "400")).picture?.pixels[3]).toBe(68);
    expect((await loadSprite(folder, "particle", "cloud")).picture?.pixels[3]).toBe(85);
  });

  it("should give a problem that names the file the client looks for when the library is not there", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY), buildFile("SAMP/samaps.txd", LIBRARY)]);

    expect((await loadSprite(folder, "SAMAPS", "white")).problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "models/txd/SAMAPS.txd", message: "models/txd/SAMAPS.txd is not in the game folder." }]);
    expect((await loadSprite(folder, "vehicleprev", "400")).problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "SAMP/vehicles128.txd", message: "SAMP/vehicles128.txd is not in the game folder." }]);
  });

  it("should look a texture up by the bytes the game receives for its name", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY)]);

    expect((await loadSprite(folder, "hud", "\u00C0\uE0E9t\uE0E9")).picture).not.toBeNull();
    expect((await loadSprite(folder, "hud", "\u0080\u00E9t\u00E9")).picture).toBeNull();
  });

  it("should give the picture it read before, from what was read", async () => {
    const reads: Array<string> = [];
    const folder = findGameFolder([buildFile("models/txd/LD_SPAC.txd", LIBRARY, reads)]);
    const first = await loadSprite(folder, "ld_spac", "white");
    const second = await loadSprite(folder, "LD_SPAC", "WHITE", first.cache);

    expect(reads).toEqual(["models/txd/LD_SPAC.txd"]);
    expect(second.picture).toBe(first.picture);
  });
});

describe("loadLibrary", () => {
  it("should list the textures of the dictionary of a custom model", async () => {
    const files = { model: buildModel(), dictionary: buildTextures("logo", "badge") };
    const library = await loadLibrary(null, "mdl-2000", addCustomModel({ model: -2000, base: 1500 }, files, EMPTY_GAME_CACHE).cache);

    expect(library.path).toBe("custom/1500/-2000.txd");
    expect(library.textures.map(texture => texture.name)).toEqual(["logo", "badge"]);
  });

  it("should list the textures of a library with their sizes and whether the game takes them to have alpha", async () => {
    const loaded = await loadLibrary(findGameFolder([buildFile("models/txd/ld_test.txd", LIBRARY)]), "LD_TEST");

    expect(loaded.path).toBe("models/txd/LD_TEST.txd");
    expect(loaded.problems).toEqual([]);
    expect(loaded.textures).toEqual([
      { name: "white", width: 4, height: 4, hasAlpha: false },
      { name: "Cutout", width: 4, height: 4, hasAlpha: true },
      { name: "glass", width: 4, height: 4, hasAlpha: true },
      { name: "flagless", width: 2, height: 1, hasAlpha: true },
      { name: "flagged", width: 1, height: 1, hasAlpha: false },
      { name: "torn", width: 4, height: 4, hasAlpha: true },
      { name: "big", width: 8, height: 4, hasAlpha: true },
      { name: "TWICE", width: 8, height: 4, hasAlpha: true },
      { name: "\u00C0\uE0E9t\uE0E9", width: 4, height: 4, hasAlpha: true },
    ]);
  });

  it("should give each name as a sprite can write it", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY)]);
    const { textures, cache } = await loadLibrary(folder, "hud");

    for (const texture of textures) {
      const { picture } = await loadSprite(folder, "hud", texture.name, cache);

      expect([picture?.width, picture?.height, picture?.hasAlpha]).toEqual([texture.width, texture.height, texture.hasAlpha]);
    }
  });

  it("should decode nothing, and read the file once", async () => {
    const reads: Array<string> = [];
    const folder = findGameFolder([buildFile("models/hud.txd", LIBRARY, reads)]);
    const first = await loadLibrary(folder, "hud");
    const second = await loadLibrary(null, "HUD", first.cache);

    expect(reads).toEqual(["models/hud.txd"]);
    expect(first.cache.pictures.size).toBe(0);
    expect(second.textures).toEqual(first.textures);
    expect(second.cache).toBe(first.cache);
  });

  it("should give no texture and a problem for a library that is not there", async () => {
    const loaded = await loadLibrary(findGameFolder([buildFile("models/hud.txd", LIBRARY)]), "ld_none");

    expect(loaded.path).toBe("models/txd/ld_none.txd");
    expect(loaded.textures).toEqual([]);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "models/txd/ld_none.txd", message: "models/txd/ld_none.txd is not in the game folder." }]);
  });

  it("should give no texture and a problem for a library that is no texture dictionary", async () => {
    const loaded = await loadLibrary(findGameFolder([buildFile("models/txd/ld_test.txd", [7, 7, 7])]), "ld_test");

    expect(loaded.textures).toEqual([]);
    expect(loaded.problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_DICTIONARY]);
  });

  it("should give nothing of a library the game gives up for one texture, not even the textures that are sound", async () => {
    const bytes = buildDictionary([buildTexture({ name: "sound" }), buildTexture({ name: "unflagged", flags: 0x01 })]);
    const folder = findGameFolder([buildFile("models/txd/ld_test.txd", bytes)]);
    const library = await loadLibrary(folder, "ld_test");
    const sprite = await loadSprite(folder, "ld_test", "sound", library.cache);

    expect(library.textures).toEqual([]);
    expect(sprite.picture).toBeNull();
    expect(sprite.cache.pictures.size).toBe(0);
    expect(sprite.problems).toEqual(library.problems);
    expect(sprite.problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_DICTIONARY]);
  });
});
