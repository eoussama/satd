import type { IGameFolder, IGamePart } from "../../src/types/game-folder.type.ts";

import { describe, expect, it } from "vitest";

import { PREVIEW_PATHS } from "../../src/consts/path.const.ts";
import { EGamePart } from "../../src/enums/game-part.enum.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { buildFile } from "../builders/file.builder.ts";



/**
 * @description
 * The paths of a whole game, from its own folder: every file the editor knows by its name, three sprite libraries,
 * and files the editor does not read
 */
const GAME: ReadonlyArray<string> = [
  "gta_sa.exe",
  "anim/ped.ifp",
  "data/fonts.dat",
  "data/gta.dat",
  "data/default.dat",
  "data/default.ide",
  "data/vehicles.ide",
  "data/peds.ide",
  "data/handling.cfg",
  "data/carcols.dat",
  "data/animgrp.dat",
  "models/fonts.txd",
  "models/hud.txd",
  "models/particle.txd",
  "models/pcbtns.txd",
  "models/gta3.img",
  "models/gta_int.img",
  "models/cutscene.img",
  "models/generic/vehicle.txd",
  "models/txd/LD_SPAC.txd",
  "models/txd/ld_beat.txd",
  "models/txd/LOADSCS.txd",
  "SAMP/samaps.txd",
  "SAMP/vehicles128.txd",
  "SAMP/SAMP.img",
  "SAMP/SAMPCOL.img",
  "SAMP/samp.ide",
  "SAMP/custom.ide",
  "SAMP/CUSTOM.img",
];

/**
 * @description
 * Find the game in a listing given as paths alone
 *
 * @param paths - The paths of the listing
 * @returns The game's folder
 */
function find(paths: ReadonlyArray<string>): IGameFolder {
  return findGameFolder(paths.map(path => buildFile(path)));
}

/**
 * @description
 * Take one part out of what was found of a game
 *
 * @param folder - The game's folder
 * @param part - The part to take
 * @returns What the folder has of the part
 */
function partOf(folder: IGameFolder, part: IGamePart["part"]): IGamePart {
  return folder.parts.find(entry => entry.part === part) ?? { part, found: [], missing: [], message: "no such part" };
}

describe("findGameFolder", () => {
  it("should find the game at the top of a listing that starts in its folder", () => {
    const folder = find(GAME);

    expect(folder.root).toBe("");
    expect(Array.from(folder.files.keys())).toEqual(GAME.map(path => path.toLowerCase()));
  });

  it("should find the game in the folder the user picked, whose name a folder input puts in front", () => {
    const folder = find(GAME.map(path => `GTA San Andreas/${path}`));

    expect(folder.root).toBe("GTA San Andreas");
    expect(Array.from(folder.files.keys())).toEqual(GAME.map(path => path.toLowerCase()));
  });

  it("should find the game in a folder below the one the user picked", () => {
    const folder = find(["Games/readme.txt", ...GAME.map(path => `Games/Rockstar/GTA San Andreas/${path}`), "Games/Other/data/level.dat"]);

    expect(folder.root).toBe("Games/Rockstar/GTA San Andreas");
    expect(folder.files.size).toBe(GAME.length);
    expect(folder.files.has("readme.txt")).toBe(false);
  });

  it("should find the game however deep its folder lies, by the end of each path alone", () => {
    const above = Array.from({ length: 60 }, (_, depth) => `d${depth}`).join("/");
    const folder = find([`${above}/models/generic/vehicle.txd`, `${above}/models/txd/ld_spac.txd`, `${above}/data/fonts.dat`, `${above}/models/models/txd/coach.txd`, `${above}/a/b/c/d/e.txt`]);

    expect(folder.root).toBe(above);
    expect(Array.from(folder.files.keys())).toEqual(["models/generic/vehicle.txd", "models/txd/ld_spac.txd", "data/fonts.dat", "models/models/txd/coach.txd", "a/b/c/d/e.txt"]);
  });

  it("should find the game whatever the case of the letters and whichever way the slashes lean", () => {
    const folder = find(GAME.map((path, index) => `Gta\\${index % 2 === 0 ? path.toUpperCase() : path.toLowerCase()}`.replaceAll("/", "\\")));

    expect(folder.root).toBe("Gta");
    expect(Array.from(folder.files.keys())).toEqual(GAME.map(path => path.toLowerCase()));
    expect(folder.parts.every(part => part.message === null)).toBe(true);
  });

  it("should find the game from a models folder that was handed over on its own", () => {
    const folder = find(["models/fonts.txd", "models/hud.txd", "models/txd/ld_spac.txd", "models/coach.dff"]);

    expect(folder.root).toBe("");
    expect(Array.from(folder.files.keys())).toEqual(["models/fonts.txd", "models/hud.txd", "models/txd/ld_spac.txd", "models/coach.dff"]);
  });

  it("should find the game from a data folder that was handed over on its own", () => {
    const folder = find(["data/fonts.dat", "data/carcols.dat"]);

    expect(folder.root).toBe("");
    expect(partOf(folder, EGamePart.FONT_DATA)).toEqual({ part: EGamePart.FONT_DATA, found: ["data/fonts.dat"], missing: [], message: null });
  });

  it("should take the folder most known files lie under when a listing holds two games", () => {
    expect(find(["Old/models/fonts.txd", "New/models/fonts.txd", "New/data/fonts.dat"]).root).toBe("New");

    const folder = find(["New/models/fonts.txd", "New/data/fonts.dat", "Old/models/fonts.txd", "Old/models/hud.txd", "Old/models/txd/a.txd"]);

    expect(folder.root).toBe("Old");
    expect(Array.from(folder.files.keys())).toEqual(["models/fonts.txd", "models/hud.txd", "models/txd/a.txd"]);
  });

  it("should take the folder nearer the top of two that hold as many known files", () => {
    expect(find(["Backup/Deep/models/fonts.txd", "Game/models/fonts.txd"]).root).toBe("Game");
    expect(find(["Game/models/fonts.txd", "Backup/Deep/models/fonts.txd"]).root).toBe("Game");
  });

  it("should take the first of two folders that are as near the top and hold as many known files", () => {
    expect(find(["B/models/fonts.txd", "A/models/fonts.txd"]).root).toBe("B");
    expect(find(["A/models/fonts.txd", "B/models/fonts.txd"]).root).toBe("A");
  });

  it("should write the game's folder as the listing first writes it", () => {
    expect(find(["My Games/GTA/models/fonts.txd", "my games/gta/DATA/FONTS.DAT"]).root).toBe("My Games/GTA");
  });

  it("should write the game's folder with a slash between its names, whichever way the listing leans its own", () => {
    expect(find(["D:\\Games\\GTA San Andreas\\models\\fonts.txd"]).root).toBe("D:/Games/GTA San Andreas");
  });

  it("should find a game that lies in a folder named like one of its own", () => {
    const folder = find(["a/models/txd/models/hud.txd", "a/models/txd/models/fonts.txd", "a/models/fonts.txd"]);

    expect(folder.root).toBe("a/models/txd");
    expect(Array.from(folder.files.keys())).toEqual(["models/hud.txd", "models/fonts.txd"]);
  });

  it("should keep the first of two files that have one place in the game's folder", () => {
    const first = buildFile("models/HUD.txd", [1]);
    const second = buildFile("Models/hud.TXD", [2, 2]);
    const folder = findGameFolder([first, second, buildFile("models/fonts.txd")]);

    expect(folder.files.get("models/hud.txd")).toBe(first);
    expect(folder.files.size).toBe(2);
  });

  it("should take files that were handed over with no folder by their names", () => {
    const folder = find(["FONTS.DAT", "Fonts.txd", "hud.txd", "particle.txd", "pcbtns.txd", "samaps.txd", "vehicles128.txd", "gta3.img", "gta_int.img", "SAMP.img"]);

    expect(folder.root).toBeNull();
    expect(Array.from(folder.files.keys())).toEqual([
      "data/fonts.dat",
      "models/fonts.txd",
      "models/hud.txd",
      "models/particle.txd",
      "models/pcbtns.txd",
      "samp/samaps.txd",
      "samp/vehicles128.txd",
      "models/gta3.img",
      "models/gta_int.img",
      "samp/samp.img",
    ]);
    expect(folder.parts.slice(0, 5).map(part => part.message)).toEqual([null, null, "models/txd was not found. A sprite whose library is missing is drawn as its rectangle with its name, at its own place and size.", null, null]);
    expect(partOf(folder, EGamePart.MODELS).found).toEqual(["SAMP.img", "gta3.img", "gta_int.img"]);
  });

  it("should take any other texture dictionary that was handed over with no folder for a sprite library", () => {
    const folder = find(["LD_SPAC.txd", "mdl-2000.TXD", "notes.txt", "txd"]);

    expect(folder.root).toBeNull();
    expect(Array.from(folder.files.keys())).toEqual(["models/txd/ld_spac.txd", "models/txd/mdl-2000.txd"]);
    expect(partOf(folder, EGamePart.SPRITES).found).toEqual(["LD_SPAC.txd", "mdl-2000.TXD"]);
  });

  it("should put a dictionary the game makes itself where the game keeps it, when it was handed over with no folder", () => {
    const folder = find(["vehicle.txd", "effectsPC.txd", "plant1.txd"]);

    expect(Array.from(folder.files.keys())).toEqual(["models/generic/vehicle.txd", "models/effectspc.txd", "models/grass/plant1.txd"]);
    expect(partOf(folder, EGamePart.SPRITES).found).toEqual([]);
  });

  it("should know the game's folder by a dictionary the game makes itself", () => {
    expect(find(["Game/models/generic/vehicle.txd", "Game/readme.txt"]).root).toBe("Game");
    expect(find(["Game/models/grass/plant1.txd"]).root).toBe("Game");
    expect(find(["Game/models/effectsPC.txd"]).root).toBe("Game");
  });

  it("should take the sprite libraries from their folder when it was handed over without the one above it", () => {
    const folder = find(["txd/LD_SPAC.txd", "txd/ld_beat.txd", "txd/readme.txt"]);

    expect(folder.root).toBeNull();
    expect(Array.from(folder.files.keys())).toEqual(["models/txd/ld_spac.txd", "models/txd/ld_beat.txd"]);
    expect(partOf(folder, EGamePart.SPRITES)).toEqual({
      part: EGamePart.SPRITES,
      found: ["txd/LD_SPAC.txd", "txd/ld_beat.txd"],
      missing: ["models/hud.txd", "models/particle.txd"],
      message: "models/hud.txd and models/particle.txd were not found. A sprite whose library is missing is drawn as its rectangle with its name, at its own place and size.",
    });
  });

  it("should take a file by its name whatever folder it lies in, when no folder of the listing is the game's", () => {
    const folder = find(["My TextDraws\\Fonts\\FONTS.DAT", "My TextDraws/Fonts/fonts.txd", "My TextDraws/logos.txd", "generic/vehicle.txd", "My TextDraws/notes.txt", ""]);

    expect(folder.root).toBeNull();
    expect(Array.from(folder.files.keys())).toEqual(["data/fonts.dat", "models/fonts.txd", "models/txd/logos.txd", "models/generic/vehicle.txd"]);
    expect(partOf(folder, EGamePart.FONT_DATA).found).toEqual(["My TextDraws\\Fonts\\FONTS.DAT"]);
  });

  it("should keep the first of two files of one name when no folder of the listing is the game's", () => {
    const first = buildFile("one/fonts.txd", [1]);
    const second = buildFile("two/FONTS.TXD", [2, 2]);

    expect(findGameFolder([first, second]).files.get("models/fonts.txd")).toBe(first);
    expect(findGameFolder([second, first]).files.get("models/fonts.txd")).toBe(second);
  });

  it("should not take a file by its name alone once a folder of the listing is the game's", () => {
    const folder = find(["fonts.dat", "ld_spac.txd", "models/fonts.txd"]);

    expect(folder.root).toBe("");
    expect(Array.from(folder.files.keys())).toEqual(["fonts.dat", "ld_spac.txd", "models/fonts.txd"]);
    expect(partOf(folder, EGamePart.FONT_DATA).found).toEqual([]);
  });

  it("should find no game in a listing that holds none", () => {
    for (const paths of [[], ["readme.txt", "saves/one.b"], ["models/coach.dff"]]) {
      const folder = find(paths);

      expect(folder.root).toBeNull();
      expect(folder.files.size).toBe(0);
      expect(folder.parts.every(part => part.found.length === 0 && part.message !== null)).toBe(true);
    }
  });

  it("should tell of each part in the order the editor needs them", () => {
    expect(find(GAME).parts.map(part => part.part)).toEqual(Object.values(EGamePart));
  });

  it("should list what it found of each part as the listing writes it, and nothing as missing in a whole game", () => {
    const folder = find(GAME.map(path => `Game/${path.toUpperCase()}`));

    expect(folder.parts).toEqual([
      { part: EGamePart.FONT_DATA, found: ["Game/DATA/FONTS.DAT"], missing: [], message: null },
      { part: EGamePart.FONT_SHEETS, found: ["Game/MODELS/FONTS.TXD"], missing: [], message: null },
      { part: EGamePart.SPRITES, found: ["Game/MODELS/HUD.TXD", "Game/MODELS/PARTICLE.TXD", "Game/MODELS/TXD/LD_SPAC.TXD", "Game/MODELS/TXD/LD_BEAT.TXD", "Game/MODELS/TXD/LOADSCS.TXD"], missing: [], message: null },
      { part: EGamePart.BUTTONS, found: ["Game/MODELS/PCBTNS.TXD"], missing: [], message: null },
      { part: EGamePart.SAMP_SPRITES, found: ["Game/SAMP/SAMAPS.TXD", "Game/SAMP/VEHICLES128.TXD"], missing: [], message: null },
      { part: EGamePart.MODELS, found: PREVIEW_PATHS.map(path => `Game/${path.toUpperCase()}`), missing: [], message: null },
    ]);
  });

  it("should say what is missing of each part and what the editor does without it", () => {
    expect(find(["models/coach.txd", "models/txd/readme.txt", "models/txd/deep/x.txd", "models/gta3.img"]).parts).toEqual([
      {
        part: EGamePart.FONT_DATA,
        found: [],
        missing: ["data/fonts.dat"],
        message: "data/fonts.dat was not found. Text is laid out with stand-in widths, so it can break its lines elsewhere than in the game. Positions, colors, sprites and Pawn code are exact without the widths.",
      },
      {
        part: EGamePart.FONT_SHEETS,
        found: [],
        missing: ["models/fonts.txd"],
        message: "models/fonts.txd was not found. Text is drawn with a stand-in font. Where a text sits and where its lines break are the same without the sheets.",
      },
      {
        part: EGamePart.SPRITES,
        found: [],
        missing: ["models/hud.txd", "models/particle.txd", "models/txd"],
        message: "models/hud.txd, models/particle.txd and models/txd were not found. A sprite whose library is missing is drawn as its rectangle with its name, at its own place and size.",
      },
      {
        part: EGamePart.BUTTONS,
        found: [],
        missing: ["models/pcbtns.txd"],
        message: "models/pcbtns.txd was not found. The pictures of the buttons ~u~, ~d~, ~<~ and ~>~ cannot be drawn, and the room each takes in a text stays empty. The rest of the text is drawn as it is.",
      },
      {
        part: EGamePart.SAMP_SPRITES,
        found: [],
        missing: ["SAMP/samaps.txd", "SAMP/vehicles128.txd"],
        message: "SAMP/samaps.txd and SAMP/vehicles128.txd were not found. SA-MP installs them, not the game. A sprite of samaps or vehicleprev is drawn as its rectangle with its name.",
      },
      {
        part: EGamePart.MODELS,
        found: ["models/gta3.img"],
        missing: ["models/gta_int.img", "SAMP/SAMP.img", "SAMP/SAMPCOL.img", "SAMP/samp.ide", "data/default.ide", "data/vehicles.ide", "data/peds.ide", "data/gta.dat", "models/generic/vehicle.txd", "data/handling.cfg", "data/carcols.dat", "data/animgrp.dat", "anim/ped.ifp"],
        message: [
          "models/gta_int.img was not found. The objects of interiors cannot be shown.",
          "SAMP/SAMP.img, SAMP/SAMPCOL.img and SAMP/samp.ide were not found. SA-MP installs them, not the game. The objects and the skins it adds cannot be shown, or not as they are in the game.",
          "data/default.ide, data/vehicles.ide and data/peds.ide were not found. Weapons, vehicles and skins cannot be shown, since nothing says which model each number is.",
          "data/gta.dat was not found. The objects of the map cannot be shown, since nothing says which model each number is.",
          "models/generic/vehicle.txd was not found. Vehicles are shown without the textures they share, such as their lights and their number plates.",
          "data/handling.cfg was not found. Vehicles can stand nearer than they do in the game.",
          "data/carcols.dat was not found. A vehicle whose two colors are not both set is black.",
          "data/animgrp.dat and anim/ped.ifp were not found. Skins do not stand in the pose they have in the game.",
        ].join(" "),
      },
    ]);
  });

  it("should say once that no preview can be shown when the archive most models are in is missing, whatever else is", () => {
    const without = (...missing: ReadonlyArray<string>): IGamePart => partOf(find(GAME.filter(path => !missing.includes(path))), EGamePart.MODELS);

    expect(without("models/gta3.img").message).toBe("models/gta3.img was not found. A model preview is drawn as its rectangle with the number of its model.");
    expect(without("models/gta3.img", "data/gta.dat", "SAMP/samp.ide")).toMatchObject({
      missing: ["models/gta3.img", "SAMP/samp.ide", "data/gta.dat"],
      message: "models/gta3.img, SAMP/samp.ide and data/gta.dat were not found. A model preview is drawn as its rectangle with the number of its model.",
    });
  });

  it("should not miss the files a whole game can be without", () => {
    const part = partOf(find(GAME.filter(path => !["models/cutscene.img", "data/default.dat", "SAMP/custom.ide", "SAMP/CUSTOM.img"].includes(path))), EGamePart.MODELS);

    expect(part.missing).toEqual([]);
    expect(part.message).toBeNull();
  });

  it("should take for a sprite library a texture dictionary right in the folder of libraries, and nothing else", () => {
    const folder = find(["models/hud.txd", "models/particle.txd", "models/txd/ld_spac.txd", "models/txd/.txd", "models/txd/ld_spac.txd.bak", "models/txd/more/ld_none.txd", "models/txd2/ld_none.txd"]);

    expect(partOf(folder, EGamePart.SPRITES)).toEqual({
      part: EGamePart.SPRITES,
      found: ["models/hud.txd", "models/particle.txd", "models/txd/ld_spac.txd", "models/txd/.txd"],
      missing: [],
      message: null,
    });
  });

  it("should tell of the sprite libraries that only the folder of libraries is there", () => {
    const part = partOf(find(["models/txd/ld_spac.txd"]), EGamePart.SPRITES);

    expect(part.found).toEqual(["models/txd/ld_spac.txd"]);
    expect(part.missing).toEqual(["models/hud.txd", "models/particle.txd"]);
  });

  it("should read no file", () => {
    const reads: Array<string> = [];

    findGameFolder(GAME.map(path => buildFile(path, [1, 2, 3], reads)));

    expect(reads).toEqual([]);
  });
});
