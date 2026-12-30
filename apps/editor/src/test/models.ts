import type { TTestColor } from "./game.ts";

import { buildChunk, buildDictionary, buildSprite, join, toBytes } from "./game.ts";



/*
 * The files of model previews for the tests, made here from nothing: model files, archives, definition files,
 * collision files and animations in the formats the game reads, with made-up shapes, names and numbers.
 * Nothing of the game's own is in them, and no file of the game is in the repository. See docs/models.md for the formats.
 * This file draws on nothing of a browser, so that the end-to-end tests build their folder with it too.
 */

/**
 * @description
 * How many bytes a sector of an archive has
 */
const SECTOR = 2048;

/**
 * @description
 * The color the game paints with the first color of a vehicle, wherever a material of the vehicle has it
 */
export const FIRST_PAINT: TTestColor = [60, 255, 0, 255];

/**
 * @description
 * The color the game paints with the second color of a vehicle, wherever a material of the vehicle has it
 */
export const SECOND_PAINT: TTestColor = [255, 0, 175, 255];

/**
 * @description
 * The six sides of a block, each as the two ways across it from its first corner, seen from outside the block,
 * and which of its three colors it has: the front and the back, the two sides, or the top and the bottom.
 * Each corner is one of the two ends of the block along x, y and z.
 */
const SIDES: ReadonlyArray<readonly [corners: ReadonlyArray<readonly [number, number, number]>, material: number]> = [
  [[[1, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]], 0],
  [[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], 0],
  [[[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], 1],
  [[[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]], 1],
  [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], 2],
  [[[0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 0, 0]], 2],
];

/**
 * @description
 * What a model of the tests is made of: a block whose sides tell which way it is turned.
 * Whatever is left out is what a block of two units along each axis has, in three colors.
 */
export interface ITestModel {

  /**
   * @description
   * How long the block is along x, y and z, in units of the game
   */
  readonly size?: readonly [x: number, y: number, z: number];

  /**
   * @description
   * The colors of the front and the back, of the two sides, and of the top and the bottom
   */
  readonly colors?: readonly [front: TTestColor, side: TTestColor, top: TTestColor];

  /**
   * @description
   * The name of the texture on every side, none when left out
   */
  readonly texture?: string;

  /**
   * @description
   * The name of its frame, which tells a part of a vehicle from another
   */
  readonly frame?: string;

  /**
   * @description
   * The radius of the sphere of the collision model in the file, which is how far away the client puts a vehicle.
   * No collision model when left out.
   */
  readonly radius?: number;
}

/**
 * @description
 * Write numbers as the bytes of little-endian floats of 32 bits
 *
 * @param values - The numbers
 * @returns The bytes, four a number
 */
function toFloats(...values: ReadonlyArray<number>): Uint8Array<ArrayBuffer> {
  return new Uint8Array(new Float32Array(values).buffer);
}

/**
 * @description
 * Write a text in a field of a fixed size, filled with zero bytes
 *
 * @param text - The text
 * @param size - How many bytes the field takes, which is as many as the text has when left out
 * @returns The bytes of the field
 */
function toField(text: string, size: number = text.length): Array<number> {
  return Array.from({ length: size }, (_, index) => text.charCodeAt(index) || 0);
}

/**
 * @description
 * Write the lines of one of the game's text files
 *
 * @param lines - The lines
 * @returns The bytes of the file
 */
export function toLines(...lines: ReadonlyArray<string>): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(toField(lines.map(line => `${line}\r\n`).join("")));
}

/**
 * @description
 * Build a struct, the chunk that holds the data of the chunk it is in
 *
 * @param content - The bytes of its content
 * @returns The bytes of the chunk
 */
function buildStruct(...content: ReadonlyArray<ArrayLike<number>>): Uint8Array<ArrayBuffer> {
  return buildChunk(0x01, join(...content));
}

/**
 * @description
 * Build a string of a model file, filled up to a whole number of four bytes
 *
 * @param text - The text
 * @returns The bytes of the chunk
 */
function buildString(text: string): Uint8Array<ArrayBuffer> {
  return buildChunk(0x02, toField(text, (text.length + 4) & ~3));
}

/**
 * @description
 * Build a model file: one frame, one block, and the atomic that puts the block on the frame.
 * The block stands around its origin, with its front toward +y as the game's models have theirs.
 *
 * @param model - What differs from a block of two units in three colors
 * @returns The bytes of the file
 */
export function buildModel(model: ITestModel = {}): Uint8Array<ArrayBuffer> {
  const { size = [2, 2, 2], colors = [[220, 60, 50, 255], [60, 90, 220, 255], [230, 210, 90, 255]], texture, frame = "block", radius } = model;
  const extension = buildChunk(0x03);
  const named = texture === undefined ? [] : buildChunk(0x06, join(buildStruct(toBytes(0x1106, 4)), buildString(texture), buildString(""), extension));
  const materials = colors.map(color => buildChunk(0x07, join(buildStruct(toBytes(0, 4), color, toBytes(0, 4), toBytes(texture === undefined ? 0 : 1, 4), toFloats(1, 1, 1)), named, extension)));
  const corners = SIDES.flatMap(([side]) => side.map(corner => corner.map((end, axis) => (end - 0.5) * (size[axis] ?? 0))));
  const triangles = SIDES.flatMap(([, material], side) => [[side * 4 + 1, side * 4, material, side * 4 + 2], [side * 4 + 2, side * 4, material, side * 4 + 3]]);
  const geometry = buildChunk(0x0F, join(
    buildStruct(
      toBytes(0x10066, 4),
      toBytes(triangles.length, 4),
      toBytes(corners.length, 4),
      toBytes(1, 4),
      toFloats(...SIDES.flatMap(() => [0, 1, 1, 1, 1, 0, 0, 0])),
      triangles.flat().flatMap(value => toBytes(value, 2)),
      toFloats(0, 0, 0, Math.hypot(...size) / 2),
      toBytes(1, 4),
      toBytes(0, 4),
      toFloats(...corners.flat()),
    ),
    buildChunk(0x08, join(buildStruct(toBytes(materials.length, 4), ...materials.map(() => [255, 255, 255, 255])), ...materials)),
    extension,
  ));

  return buildChunk(0x10, join(
    buildStruct(toBytes(1, 4), toBytes(0, 4), toBytes(0, 4)),
    buildChunk(0x0E, join(buildStruct(toBytes(1, 4), toFloats(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0), [255, 255, 255, 255], toBytes(0, 4)), buildChunk(0x03, buildChunk(0x0253F2FE, toField(frame))))),
    buildChunk(0x1A, join(buildStruct(toBytes(1, 4)), geometry)),
    buildChunk(0x14, join(buildStruct(toBytes(0, 4), toBytes(0, 4), toBytes(5, 4), toBytes(0, 4)), extension)),
    buildChunk(0x03, radius === undefined ? [] : buildChunk(0x0253F2FA, buildCollision("", 0, radius))),
  ));
}

/**
 * @description
 * Build a dictionary of one texture, in two colors that take turns
 *
 * @param name - The name of the texture
 * @param first - One color
 * @param second - The other color
 * @returns The bytes of the file
 */
export function buildTexture(name: string, first: TTestColor = [255, 255, 255, 255], second: TTestColor = [150, 150, 150, 255]): Uint8Array<ArrayBuffer> {
  return buildDictionary([buildSprite(name, 32, first, second)]);
}

/**
 * @description
 * Build a collision model: its tag, its length, the name and the number of its model, its box and its sphere,
 * both around the origin. One is a collision file by itself, and several one after the other are too.
 *
 * @param name - The name of the model it belongs to
 * @param model - The number of that model
 * @param radius - The radius of its sphere
 * @returns The bytes of the collision model
 */
export function buildCollision(name: string, model: number, radius: number): Uint8Array<ArrayBuffer> {
  return join(toField("COL3"), toBytes(64, 4), toField(name, 22), toBytes(model, 2), toFloats(-radius, -radius, -radius, radius, radius, radius, 0, 0, 0, radius));
}

/**
 * @description
 * Build an animation file whose animations have one track each, of one bone that does not move
 *
 * @param names - The name of each animation
 * @returns The bytes of the file
 */
export function buildAnimations(...names: ReadonlyArray<string>): Uint8Array<ArrayBuffer> {
  const bodies = names.map(name => join(
    toField(name, 24),
    toBytes(1, 4),
    toBytes(10, 4),
    toBytes(1, 4),
    toField("bone", 24),
    toBytes(3, 4),
    toBytes(1, 4),
    toBytes(0, 4),
    [0, 0, 0, 0, 0, 0, 0, 16, 0, 0],
  ));
  const body = join(toField("block", 24), toBytes(bodies.length, 4), ...bodies);

  return join(toField("ANP3"), toBytes(body.length, 4), body);
}

/**
 * @description
 * Build an archive of the kind the game packs its models in: its tag, the directory that says where each file lies,
 * and the files, each from the start of a sector on
 *
 * @param files - The bytes of each file, by its name with its extension
 * @returns The bytes of the archive
 */
export function buildArchive(files: Readonly<Record<string, Uint8Array>>): Uint8Array<ArrayBuffer> {
  const names = Object.keys(files);
  let sector = Math.ceil((8 + names.length * 32) / SECTOR);

  const placed = Object.values(files).map((bytes) => {
    const start = sector;

    sector += Math.ceil(bytes.length / SECTOR);

    return [start, bytes] as const;
  });
  const archive = new Uint8Array(sector * SECTOR);

  archive.set([...toField("VER2"), ...toBytes(names.length, 4)]);

  for (const [index, [start, bytes]] of placed.entries()) {
    archive.set([...toBytes(start, 4), ...toBytes(Math.ceil(bytes.length / SECTOR), 2), ...toBytes(0, 2), ...toField(names[index] ?? "", 24)], 8 + index * 32);
    archive.set(bytes, start * SECTOR);
  }

  return archive;
}

/**
 * @description
 * Build what a folder of the tests holds for model previews, each file under its path from the folder:
 * the lists and the definition files, the files that say how a vehicle and a skin of them stand, and three archives.
 * There are two vehicles, a skin, a weapon with its icon, an object of the map that nothing but its definition names,
 * and the placeholder and an object of SA-MP. The numbers are ones the editor knows a model by. The shapes are blocks.
 *
 * @returns The bytes of each file, by its path
 */
export function buildModelFiles(): Map<string, Uint8Array<ArrayBuffer>> {
  return new Map([
    ["anim/ped.ifp", buildAnimations("walk", "idle_stance")],
    ["data/animgrp.dat", toLines("man, ped, walkcycle, 4", "walk", "run", "sprint", "IDLE_STANCE", "end")],
    ["data/carcols.dat", toLines("col", "0,0,0", "end", "car", "landstal, 9,10, 3,1", "infernus, 5,6, 7,8, 9,10", "end")],
    ["data/default.dat", toLines("IDE DATA\\DEFAULT.IDE", "IDE DATA\\VEHICLES.IDE", "IDE DATA\\PEDS.IDE")],
    ["data/default.ide", toLines("weap", "346, colt45, colt45, null, 1, 50, 0", "end")],
    ["data/gta.dat", toLines("IDE DATA\\MAPS\\town.IDE")],
    ["data/handling.cfg", toLines(...["INFERNUS", "LANDSTAL"].map(name => `${name} 1400 2700 1.5 0 0 -0.25 70 0.7 0.8 0.5 5 240 30 10 4 P 11 0.5 0 30 1.5 0.1 0 0.25 -0.2 0.5 0.4 0.3 0.7 9500 0 0 1 1 1`))],
    ["data/maps/town.ide", toLines("objs", "1500, test_crate, test_crates, 150, 0", "end")],
    ["data/peds.ide", toLines("peds", "0, null, generic, PLAYER1, STAT_PLAYER, player, 0, 0, null, 9, 9", "7, male01, male01, CIVMALE, STAT_GUY, man, 110F, 0, null, 6, 7", "end")],
    ["data/vehicles.ide", toLines("cars", "400, landstal, landstal, car, LANDSTAL, LANDSTAL, null, normal, 10, 0, 0, -1, 0.7, 0.7, 0", "411, infernus, infernus, car, INFERNUS, INFERNUS, null, normal, 10, 0, 0, -1, 0.7, 0.7, 0", "end")],
    ["models/generic/vehicle.txd", buildTexture("vehiclelights128")],
    ["models/gta3.img", buildArchive({
      "colt45.dff": buildModel({ size: [0.1, 0.4, 0.3], texture: "steel" }),
      "colt45.txd": buildDictionary([buildSprite("steel", 32, [120, 130, 140, 255], [60, 70, 80, 255]), buildSprite("colt45icon", 32, [255, 160, 0, 255], [60, 30, 0, 255], "dxt3")]),
      "infernus.dff": buildModel({ size: [1.8, 4.2, 1.2], colors: [FIRST_PAINT, SECOND_PAINT, [240, 240, 240, 255]], frame: "chassis", radius: 2.4 }),
      "infernus.txd": buildTexture("infernusside"),
      "landstal.dff": buildModel({ size: [1.8, 4, 2], colors: [SECOND_PAINT, FIRST_PAINT, [90, 90, 90, 255]], frame: "chassis", radius: 2.4 }),
      "landstal.txd": buildTexture("landstalside"),
      "male01.dff": buildModel({ size: [0.6, 0.4, 1.8], colors: [[230, 190, 150, 255], [120, 90, 70, 255], [40, 30, 20, 255]] }),
      "male01.txd": buildTexture("cloth"),
      "test_crate.dff": buildModel({ texture: "wood" }),
      "test_crates.txd": buildTexture("wood", [180, 130, 70, 255], [140, 95, 45, 255]),
      "town.col": buildCollision("test_crate", 1500, 1.8),
    })],
    ["models/gta_int.img", buildArchive({ "rooms.col": buildCollision("sofa", 0, 1) })],
    ["SAMP/samp.ide", toLines("objs", "18631, NoModelFile, NoModelFile, 100, 0", "18632, FishingRod, FishingRod, 100, 0", "end")],
    ["SAMP/SAMP.img", buildArchive({
      "NoModelFile.dff": buildModel({ colors: [[255, 255, 255, 255], [200, 200, 200, 255], [120, 120, 120, 255]] }),
      "NoModelFile.txd": buildTexture("nothing"),
      "FishingRod.dff": buildModel({ size: [0.2, 0.2, 2], texture: "rod" }),
      "FishingRod.txd": buildTexture("rod", [90, 200, 120, 255], [30, 90, 60, 255]),
    })],
    ["SAMP/SAMPCOL.img", buildArchive({ "samp.col": join(buildCollision("NoModelFile", 18631, 1.8), buildCollision("FishingRod", 18632, 1.1)) })],
  ]);
}
