import type { ILibraryFile } from "../../src/types/library.type.ts";

import type { TReading } from "../builders/game.builder.ts";

import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { addCustomModel } from "../../src/helpers/custom.helper.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { findLibraryPath, getLibraryPath, isLibraryPlace, listLibraries, locateLibrary } from "../../src/helpers/library.helper.ts";
import { buildFile } from "../builders/file.builder.ts";
import { buildGame, buildTextures } from "../builders/game.builder.ts";
import { buildModel } from "../builders/model.builder.ts";



/**
 * @description
 * List the libraries of a listing given as paths alone, each file as long as its place in the listing
 *
 * @param paths - The paths of the listing
 * @returns The libraries of the game's folder
 */
function list(paths: ReadonlyArray<string>): Array<ILibraryFile> {
  return listLibraries(findGameFolder(paths.map((path, index) => buildFile(path, new Uint8Array(index)))));
}

describe("isLibraryPlace", () => {
  it("should take a texture dictionary right in the folder of libraries", () => {
    expect(isLibraryPlace("models/txd/ld_spac.txd")).toBe(true);
    expect(isLibraryPlace("models/txd/.txd")).toBe(true);
  });

  it("should not take a file that lies elsewhere", () => {
    expect(isLibraryPlace("models/hud.txd")).toBe(false);
    expect(isLibraryPlace("models/txd2/ld_spac.txd")).toBe(false);
    expect(isLibraryPlace("txd/ld_spac.txd")).toBe(false);
    expect(isLibraryPlace("models/txd/more/ld_spac.txd")).toBe(false);
  });

  it("should not take a file that is no texture dictionary", () => {
    expect(isLibraryPlace("models/txd/ld_spac.txd.bak")).toBe(false);
    expect(isLibraryPlace("models/txd/readme.txt")).toBe(false);
    expect(isLibraryPlace("models/txd")).toBe(false);
  });
});

describe("getLibraryPath", () => {
  it("should find the two libraries of SA-MP in the files SA-MP installs", () => {
    expect(getLibraryPath("samaps")).toBe("SAMP/samaps.txd");
    expect(getLibraryPath("vehicleprev")).toBe("SAMP/vehicles128.txd");
  });

  it("should know the two libraries of SA-MP by their exact names alone", () => {
    expect(getLibraryPath("SAMAPS")).toBe("models/txd/SAMAPS.txd");
    expect(getLibraryPath("Samaps")).toBe("models/txd/Samaps.txd");
    expect(getLibraryPath("VEHICLEPREV")).toBe("models/txd/VEHICLEPREV.txd");
    expect(getLibraryPath("vehicleprevx")).toBe("models/txd/vehicleprevx.txd");
    expect(getLibraryPath("samap")).toBe("models/txd/samap.txd");
  });

  it("should find hud in the game's own HUD dictionary, in any case", () => {
    expect(getLibraryPath("hud")).toBe("models/hud.txd");
    expect(getLibraryPath("HUD")).toBe("models/hud.txd");
    expect(getLibraryPath("Hud")).toBe("models/hud.txd");
  });

  it("should find a dictionary the game makes itself before any file of the folder of libraries", () => {
    expect(getLibraryPath("particle")).toBe("models/particle.txd");
    expect(getLibraryPath("PARTICLE")).toBe("models/particle.txd");
    expect(getLibraryPath("fonts")).toBe("models/fonts.txd");
    expect(getLibraryPath("ps2btns")).toBe("models/pcbtns.txd");
    expect(getLibraryPath("vehicle")).toBe("models/generic/vehicle.txd");
    expect(getLibraryPath("FX")).toBe("models/effectsPC.txd");
    expect(getLibraryPath("Grass_PC")).toBe("models/grass/plant1.txd");
  });

  it("should look for a dictionary of the game by the whole of a name of up to 10 characters", () => {
    expect(getLibraryPath("particles")).toBe("models/txd/particles.txd");
    expect(getLibraryPath("hu")).toBe("models/txd/hu.txd");
    expect(getLibraryPath("pcbtns")).toBe("models/txd/pcbtns.txd");
  });

  it("should look for a dictionary of the game by the first 10 characters of a longer name", () => {
    expect(getLibraryPath("abcdefghijk")).toBe("models/txd/abcdefghijk.txd");
    expect(getLibraryPath("particle  x")).toBe("models/txd/particle  x.txd");
  });

  it("should fold the case of the letters a to z alone when it looks for a dictionary of the game", () => {
    expect(getLibraryPath("H\u00DCD")).toBe("models/txd/H\u00DCD.txd");
    expect(getLibraryPath("\u212AX")).toBe("models/txd/\u212AX.txd");
  });

  it("should find any other library in the folder of libraries, under its whole name as it is written", () => {
    expect(getLibraryPath("LD_SPAC")).toBe("models/txd/LD_SPAC.txd");
    expect(getLibraryPath("ld_spac")).toBe("models/txd/ld_spac.txd");
    expect(getLibraryPath("load0uk_extra")).toBe("models/txd/load0uk_extra.txd");
    expect(getLibraryPath("")).toBe("models/txd/.txd");
  });

  it("should take the library of a custom model for any other", () => {
    expect(getLibraryPath("mdl-2000")).toBe("models/txd/mdl-2000.txd");
  });
});

describe("findLibraryPath", () => {
  const files = { model: buildModel(), dictionary: buildTextures("logo") };
  const { cache } = addCustomModel({ model: -2000, base: 1500 }, files, EMPTY_GAME_CACHE);

  it("should find the dictionary of a custom model that is at hand", () => {
    expect(findLibraryPath("mdl-2000", cache)).toBe("custom/1500/-2000.txd");
  });

  it("should find any other library where the client looks for it, and a custom model that is not at hand as a file of its name", () => {
    for (const library of ["hud", "LD_SPAC", "samaps", "mdl-2001", "MDL-2000"]) {
      expect(findLibraryPath(library, cache)).toBe(getLibraryPath(library));
    }

    expect(findLibraryPath("mdl-2001", cache)).toBe("models/txd/mdl-2001.txd");
  });
});

describe("locateLibrary", () => {
  it("should find the dictionary of a model in the archives when the folder of libraries has no file of the name", async () => {
    const place = await locateLibrary(buildGame(), "Blades", EMPTY_GAME_CACHE);

    expect(place.path).toBe("models/gta3.img/blades.txd");
    expect(place.cache.files.has("models/gta3.img/blades.txd")).toBe(true);
    expect((await locateLibrary(null, "blades", place.cache)).path).toBe(place.path);
  });

  it("should take the file of the folder of libraries before any archive, and look in none for a library the game has elsewhere", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({ "models/txd/blades.txd": buildTextures("other") }, readings);

    expect((await locateLibrary(folder, "blades", EMPTY_GAME_CACHE)).path).toBe("models/txd/blades.txd");
    expect((await locateLibrary(folder, "hud", EMPTY_GAME_CACHE)).path).toBe("models/hud.txd");
    expect((await locateLibrary(folder, "samaps", EMPTY_GAME_CACHE)).cache).toBe(EMPTY_GAME_CACHE);
    expect(readings).toEqual([]);
  });

  it("should give the place the client looks in last for a library that is nowhere, or whose name is longer than the game looks for", async () => {
    const folder = buildGame({ "SAMP/CUSTOM.img": { "desert_eagle.txd": buildTextures("icon") } });

    expect((await locateLibrary(folder, "nowhere", EMPTY_GAME_CACHE)).path).toBe("models/txd/nowhere.txd");
    expect((await locateLibrary(folder, "desert_eagle", EMPTY_GAME_CACHE)).path).toBe("models/txd/desert_eagle.txd");
  });
});

describe("listLibraries", () => {
  it("should list the dictionary of each custom model that is at hand, under the name a sprite reaches it by", () => {
    const files = { model: buildModel(), dictionary: buildTextures("logo") };
    const { cache } = addCustomModel({ model: 20001, base: 7 }, files, addCustomModel({ model: -2000, base: 1500 }, files, EMPTY_GAME_CACHE).cache);
    const libraries = listLibraries(findGameFolder([buildFile("models/hud.txd")]), cache);

    expect(libraries.map(({ name, path }) => [name, path])).toEqual([["hud", "models/hud.txd"], ["mdl-2000", "custom/1500/-2000.txd"], ["mdl20001", "custom/7/20001.txd"]]);
    expect(libraries[1]?.size).toBe(files.dictionary.length);
  });

  it("should list the files of the folder of libraries under their names, as the files write them", () => {
    expect(list(["models/txd/LD_SPAC.txd", "models/txd/ld_beat.TXD", "models/txd/load0uk_extra.txd"])).toEqual([
      { name: "ld_beat", path: "models/txd/ld_beat.TXD", size: 1 },
      { name: "LD_SPAC", path: "models/txd/LD_SPAC.txd", size: 0 },
      { name: "load0uk_extra", path: "models/txd/load0uk_extra.txd", size: 2 },
    ]);
  });

  it("should list the dictionaries of the game a sprite can name, each under the name the game keeps it by", () => {
    expect(list(["Game/models/HUD.txd", "Game/models/particle.txd", "Game/models/fonts.txd", "Game/models/pcbtns.txd", "Game/models/generic/vehicle.txd", "Game/models/effectsPC.txd", "Game/models/grass/plant1.txd"]).map(library => [library.name, library.path])).toEqual([
      ["fonts", "Game/models/fonts.txd"],
      ["fx", "Game/models/effectsPC.txd"],
      ["grass_pc", "Game/models/grass/plant1.txd"],
      ["hud", "Game/models/HUD.txd"],
      ["particle", "Game/models/particle.txd"],
      ["ps2btns", "Game/models/pcbtns.txd"],
      ["vehicle", "Game/models/generic/vehicle.txd"],
    ]);
  });

  it("should list the two libraries of SA-MP under the names the client knows them by", () => {
    expect(list(["SAMP\\samaps.txd", "SAMP\\vehicles128.txd"])).toEqual([
      { name: "samaps", path: "SAMP\\samaps.txd", size: 0 },
      { name: "vehicleprev", path: "SAMP\\vehicles128.txd", size: 1 },
    ]);
  });

  it("should leave out a file of the folder of libraries that is named like a dictionary the game already has", () => {
    expect(list(["models/hud.txd", "models/txd/HUD.txd", "models/txd/particle.txd", "models/txd/fx.txd"])).toEqual([{ name: "hud", path: "models/hud.txd", size: 0 }]);
  });

  it("should leave out a file of the folder of libraries that is named like a library of SA-MP", () => {
    expect(list(["models/txd/samaps.txd", "models/txd/vehicleprev.txd", "models/fonts.txd"]).map(library => library.name)).toEqual(["fonts"]);
  });

  it("should list a file of the folder of libraries that only looks like a library of SA-MP", () => {
    expect(list(["SAMP/samaps.txd", "models/txd/SAMAPS.txd", "models/txd/vehicles128.txd"]).map(library => [library.name, library.path])).toEqual([
      ["SAMAPS", "models/txd/SAMAPS.txd"],
      ["samaps", "SAMP/samaps.txd"],
      ["vehicles128", "models/txd/vehicles128.txd"],
    ]);
  });

  it("should sort the libraries by their names without regard to case", () => {
    expect(list(["models/txd/b.txd", "models/txd/C.txd", "models/txd/A.txd", "models/hud.txd"]).map(library => library.name)).toEqual(["A", "b", "C", "hud"]);
  });

  it("should give two names that differ in their case alone one order, whichever the listing has first", () => {
    expect(list(["SAMP/samaps.txd", "models/txd/SAMAPS.txd"]).map(library => library.name)).toEqual(["SAMAPS", "samaps"]);
    expect(list(["models/txd/SAMAPS.txd", "SAMP/samaps.txd"]).map(library => library.name)).toEqual(["SAMAPS", "samaps"]);
  });

  it("should list nothing but texture dictionaries that lie right in the folder of libraries", () => {
    expect(list(["models/txd/readme.txt", "models/txd/more/x.txd", "models/coach.txd", "models/gta3.img", "data/fonts.dat"])).toEqual([]);
  });

  it("should list the dictionaries that were handed over with no folder", () => {
    expect(list(["LD_SPAC.txd", "hud.txd", "vehicle.txd", "mdl-2000.txd", "fonts.dat"]).map(library => [library.name, library.path])).toEqual([
      ["hud", "hud.txd"],
      ["LD_SPAC", "LD_SPAC.txd"],
      ["mdl-2000", "mdl-2000.txd"],
      ["vehicle", "vehicle.txd"],
    ]);
  });

  it("should list nothing for a folder that holds no library", () => {
    expect(list([])).toEqual([]);
    expect(list(["data/fonts.dat"])).toEqual([]);
  });
});
