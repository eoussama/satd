import type { IGameFile } from "../../src/types/game-file.type.ts";
import type { IGameFolder } from "../../src/types/game-folder.type.ts";

import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { join, toBytes, toField, toLines } from "./bytes.builder.ts";
import { buildDictionary, buildDxt1Block, buildTexture } from "./dictionary.builder.ts";
import { buildAnimations, buildCollision, buildModel } from "./model.builder.ts";



/**
 * @description
 * How many bytes a sector of an archive has
 */
const SECTOR = 2048;

/**
 * @description
 * A part of a file that was asked for: which file, from where on, and how many bytes
 */
export type TReading = readonly [path: string, offset: number, length: number];

/**
 * @description
 * What a file of a test game is: its bytes, or the files of an archive, each under its name
 */
export type TGameContent = Readonly<Record<string, Uint8Array>> | Uint8Array;

/**
 * @description
 * Give the bytes of a run of a file that is made of parts with nothing in between
 *
 * @param parts - Where each part starts, with its bytes
 * @param offset - Where the run starts
 * @param length - How many bytes it takes
 * @returns The bytes, with zeros where no part is
 */
function readParts(parts: ReadonlyArray<readonly [start: number, bytes: Uint8Array]>, offset: number, length: number): Uint8Array {
  const run = new Uint8Array(length);

  for (const [start, bytes] of parts) {
    const from = Math.max(start, offset);
    const to = Math.min(start + bytes.length, offset + length);

    if (from < to) {
      run.set(bytes.subarray(from - start, to - start), from - offset);
    }
  }

  return run;
}

/**
 * @description
 * Build an archive as a file of a listing. It is as long as a real one, with its files far apart,
 * and nothing but its directory and its files is in memory.
 *
 * @param path - The path of the archive
 * @param files - Its files, each under its name
 * @param readings - The list each reading is added to
 * @returns The archive
 */
export function buildArchive(path: string, files: Readonly<Record<string, Uint8Array>>, readings: Array<TReading> = []): IGameFile {
  const gap = 20_000;
  let sector = gap;

  const parts = Object.values(files).map((bytes) => {
    const start = sector;

    sector += Math.ceil(bytes.length / SECTOR) + gap;

    return [start * SECTOR, bytes] as const;
  });
  const entries = Object.keys(files).map((name, index) => join(toBytes((parts[index]?.[0] ?? 0) / SECTOR, 4), toBytes(Math.ceil((parts[index]?.[1].length ?? 0) / SECTOR), 2), toBytes(0, 2), toField(name, 24)));
  const directory = join(toField("VER2"), toBytes(entries.length, 4), ...entries);
  const size = sector * SECTOR;

  return {
    path,
    size,
    read: async (offset = 0, length = size - offset) => {
      readings.push([path, offset, length]);

      return readParts([[0, directory], ...parts], offset, length);
    },
  };
}

/**
 * @description
 * Build a dictionary of small textures of one color each
 *
 * @param names - The names of the textures
 * @returns The bytes of the file
 */
export function buildTextures(...names: ReadonlyArray<string>): Uint8Array<ArrayBuffer> {
  return buildDictionary(names.map(name => buildTexture({ name, d3dFormat: 0x31545844, rasterFormat: 0x0200, flags: 8, level: buildDxt1Block(0xF800) })));
}

/**
 * @description
 * The files of a small game with SA-MP, each under its place. It has a vehicle, a weapon, two skins, some objects,
 * and an object and a skin that SA-MP adds.
 */
export const GAME_FILES: Readonly<Record<string, TGameContent>> = {
  "anim/ped.ifp": buildAnimations({ walk: 1, idle_stance: 7 }),
  "data/animgrp.dat": toLines("man, ped, walkcycle, 4", "walk", "run", "sprint", "IDLE_STANCE", "end", "skate, skate, walkcycle, 4", "a", "b", "c", "skate_idle", "end"),
  "data/carcols.dat": toLines("col", "0,0,0", "end", "car", "wagon, 5,6, 7,8, 9,10", "end"),
  "data/default.dat": toLines("IMG MODELS\\OTHER.IMG", "IDE DATA\\DEFAULT.IDE", "IDE DATA\\VEHICLES.IDE", "IDE DATA\\PEDS.IDE"),
  "data/default.ide": toLines("weap", "335, blade, blades, null, 1, 50, 0", "end"),
  "data/gta.dat": toLines("IMG DATA\\PATHS\\CARREC.IMG", "IDE DATA\\MAPS\\town.IDE", "IPL DATA\\MAPS\\town.IPL"),
  "data/handling.cfg": toLines("WAGON 1400 2700 1.5 0 0 -0.25 70 0.7 0.8 0.5 5 240 30 10 4 P 11 0.5 0 30 1.5 0.1 0 0.25 -0.2 0.5 0.4 0.3 0.7 9500 0 0 1 1 1"),
  "data/maps/town.ide": toLines("objs", "1500, crate, crates, 150, 0", "1501, bush, plants, 150, 0", "1502, crate, crates, 150, 0", "end", "tobj", "1600, lamp_on, lamps, 100, 0, 20, 6", "end", "hier", "1700, crane, generic", "end", "txdp", "crates, woods", "end"),
  "data/peds.ide": toLines("peds", "0, null, generic, PLAYER1, STAT_PLAYER, player, 0, 0, null, 9, 9", "7, sailor, sailor, CIVMALE, STAT_GUY, man, 110F, 0, null, 6, 7", "92, roller, roller, CIVFEMALE, STAT_GIRL, skate, 110F, 0, null, 6, 7", "end"),
  "data/vehicles.ide": toLines("cars", "400, wagon, wagon, car, WAGON, WAGON, null, normal, 10, 0, 0, -1, 0.7, 0.7, 0", "end"),
  "models/generic/vehicle.txd": buildTextures("vehiclelights128", "vehiclegrunge256"),
  "models/gta3.img": {
    "blade.dff": buildModel({ texture: "steel" }),
    "blades.txd": buildTextures("steel"),
    "crate.dff": buildModel({ texture: "wood" }),
    "crates.txd": buildTextures("paper"),
    "woods.txd": buildTextures("wood", "bark"),
    "bush.dff": buildModel({ texture: "leaf" }),
    "plants.txd": buildTextures("leaf"),
    "lamp_on.dff": buildModel(),
    "lamps.txd": buildTextures(),
    "crane.dff": buildModel(),
    "sailor.dff": buildModel({ texture: "cloth" }),
    "sailor.txd": buildTextures("cloth"),
    "roller.dff": buildModel({ texture: "cloth" }),
    "roller.txd": buildTextures("cloth"),
    "wagon.dff": buildModel({ texture: "vehiclelights128", frame: "chassis" }),
    "wagon.txd": buildTextures("wagonside"),
    "town.col": join(buildCollision({ name: "crate", modelId: 1500, radius: 3, rest: 9000 }), buildCollision({ name: "crate", modelId: 1502, radius: 5 }), buildCollision({ name: "LAMP_ON", radius: 2, rest: 40 })),
  },
  "models/gta_int.img": {
    "skate.ifp": buildAnimations({ skate_idle: 9 }),
    "rooms.col": buildCollision({ name: "sofa", radius: 1 }),
  },
  "SAMP/CUSTOM.img": {},
  "SAMP/samp.ide": toLines("objs", "18631, NoModelFile, NoModelFile, 100, 0", "19000, candle, candles, 100, 0", "end"),
  "SAMP/SAMP.img": {
    "NoModelFile.dff": buildModel(),
    "NoModelFile.txd": buildTextures(),
    "candle.dff": buildModel({ texture: "wax" }),
    "candles.txd": buildTextures("wax"),
    "MACCER.DFF": buildModel(),
    "MACCER.TXD": buildTextures(),
  },
  "SAMP/SAMPCOL.img": {
    "AllSAMPCOLs.col": join(buildCollision({ name: "NoModelFile", modelId: 18631, radius: 1 }), buildCollision({ name: "candle", modelId: 19000, radius: 0.5 })),
  },
};

/**
 * @description
 * Build the folder of the small game with SA-MP
 *
 * @param changes - The files that differ from those of the small game, each under its place, with null for one that is missing
 * @param readings - The list each reading of a file is added to
 * @returns The folder
 */
export function buildGame(changes: Readonly<Record<string, TGameContent | null>> = {}, readings: Array<TReading> = []): IGameFolder {
  const files = Object.entries({ "gta_sa.exe": new Uint8Array(0), ...GAME_FILES, ...changes }).flatMap(([path, content]): ReadonlyArray<IGameFile> => {
    if (content === null) {
      return [];
    }

    if (!(content instanceof Uint8Array)) {
      return [buildArchive(path, content, readings)];
    }

    return [{
      path,
      size: content.length,
      read: async (offset = 0, length = content.length - offset) => {
        readings.push([path, offset, length]);

        return content.slice(offset, offset + length);
      },
    }];
  });

  return findGameFolder(files);
}
