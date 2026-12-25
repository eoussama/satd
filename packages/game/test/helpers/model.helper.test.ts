import type { IGameCache } from "../../src/types/game-cache.type.ts";
import type { ILoadedModel } from "../../src/types/game-load.type.ts";
import type { TReading } from "../builders/game.builder.ts";

import { EPreviewKind } from "@satd/preview";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { MAX_KEPT_MODELS } from "../../src/consts/model.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { addCustomModel } from "../../src/helpers/custom.helper.ts";
import { loadModel } from "../../src/helpers/model.helper.ts";
import { toLines } from "../builders/bytes.builder.ts";
import { buildGame, buildTextures, GAME_FILES } from "../builders/game.builder.ts";
import { buildCollision, buildModel } from "../builders/model.builder.ts";



/**
 * @description
 * List the names of the textures of a model, dictionary by dictionary
 *
 * @param loaded - The model
 * @returns The names
 */
function listTextures(loaded: ILoadedModel): ReadonlyArray<ReadonlyArray<string>> | undefined {
  return loaded.model.source?.dictionaries.map(dictionary => dictionary.map(texture => texture.name));
}

/**
 * @description
 * List what is wrong with a model, each problem by its code and its file
 *
 * @param loaded - The model
 * @returns The codes and the files
 */
function listProblems(loaded: ILoadedModel): ReadonlyArray<readonly [string, string | null]> {
  return loaded.problems.map(problem => [problem.code, problem.path]);
}

describe("loadModel", () => {
  it("should read a vehicle with the textures all vehicles share, its own, its handling and the colors the game gives it", async () => {
    const loaded = await loadModel(buildGame(), 400, EMPTY_GAME_CACHE);

    expect(loaded.model.subject).toMatchObject({ kind: EPreviewKind.VEHICLE, model: 400 });
    expect(listTextures(loaded)).toEqual([["vehiclelights128", "vehiclegrunge256"], ["wagonside"]]);
    expect(loaded.model.source).toMatchObject({ bounds: null, animation: null, handling: { suspensionForce: 1.5, suspensionLowerLimit: expect.closeTo(-0.2) } });
    expect(Array.from(loaded.model.source?.paint ?? [])).toEqual([7, 8, 0, 0]);
    expect(loaded.model.source?.palette.length).toBe(256);
    expect(loaded.problems).toEqual([]);
  });

  it("should give a vehicle whose list has one entry that entry, and one with no list none", async () => {
    const paint = async (line: string): Promise<ArrayLike<number> | null | undefined> => (await loadModel(buildGame({ "data/carcols.dat": toLines("car", line, "end") }), 400, EMPTY_GAME_CACHE)).model.source?.paint;

    expect(Array.from(await paint("WAGON, 3,4") ?? [])).toEqual([3, 4, 0, 0]);
    expect(await paint("other, 3,4")).toBeNull();
  });

  it("should decode the textures all vehicles share once", async () => {
    const vehicles = toLines("cars", "400, wagon, wagon, car, WAGON, WAGON, null, normal, 10, 0, 0, -1, 0.7, 0.7, 0", "401, wagon, wagon, car, WAGON, WAGON, null, normal, 10, 0, 0, -1, 0.7, 0.7, 0", "end");
    const folder = buildGame({ "data/vehicles.ide": vehicles });
    const first = await loadModel(folder, 400, EMPTY_GAME_CACHE);
    const second = await loadModel(folder, 401, first.cache);

    expect(second.model.source?.dictionaries[0]).toBe(first.model.source?.dictionaries[0]);
  });

  it("should read a skin with the animation of its group", async () => {
    const loaded = await loadModel(buildGame(), 92, EMPTY_GAME_CACHE);

    expect(loaded.model.subject.kind).toBe(EPreviewKind.SKIN);
    expect(loaded.model.source?.animation?.[0]?.boneId).toBe(9);
    expect(loaded.model.source).toMatchObject({ bounds: null, handling: null, paint: null });
    expect(listTextures(loaded)).toEqual([["cloth"]]);
  });

  it("should read an object with its bounds, and of its dictionaries only the textures it names", async () => {
    const loaded = await loadModel(buildGame(), 1500, EMPTY_GAME_CACHE);

    expect(loaded.model.subject.kind).toBe(EPreviewKind.OBJECT);
    expect(loaded.model.source?.bounds?.radius).toBe(3);
    expect(listTextures(loaded)).toEqual([[], ["wood"]]);
    expect(loaded.problems).toEqual([]);
  });

  it("should not look for the bounds of a weapon or of a clump, which are fixed", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({}, readings);
    const weapon = await loadModel(folder, 335, EMPTY_GAME_CACHE);
    const clump = await loadModel(folder, 1700, weapon.cache);

    expect([weapon, clump].map(({ model }) => model.source?.bounds)).toEqual([null, null]);
    expect(readings.some(([path]) => path === "SAMP/SAMPCOL.img")).toBe(false);
  });

  it("should look for no file of the dictionary the game keeps empty", async () => {
    const loaded = await loadModel(buildGame(), 1700, EMPTY_GAME_CACHE);

    expect(listTextures(loaded)).toEqual([[]]);
    expect(loaded.problems).toEqual([]);
  });

  it("should take a dictionary the game makes from a file of its folder from there", async () => {
    const folder = buildGame({ "SAMP/samp.ide": toLines("objs", "19000, candle, Particle, 100, 0", "end"), "models/particle.txd": buildTextures("wax", "smoke") });

    expect(listTextures(await loadModel(folder, 19000, EMPTY_GAME_CACHE))).toEqual([["wax"]]);
  });

  it("should read the placeholder of the client for a number no model has", async () => {
    const loaded = await loadModel(buildGame(), 5555, EMPTY_GAME_CACHE);

    expect(loaded.model.subject.model).toBe(18631);
    expect(loaded.model.source?.bounds?.radius).toBe(1);
  });

  it("should read nothing for a number the client never renders", async () => {
    const loaded = await loadModel(buildGame(), 320, EMPTY_GAME_CACHE);

    expect(loaded.model).toEqual({ subject: { kind: EPreviewKind.NONE, model: 320, definition: null }, source: null, problems: [], paintProblems: [] });
    expect(loaded.problems).toEqual([]);
  });

  it("should read a custom model with its own two files, and what the model it is based on lends it", async () => {
    const files = { model: buildModel({ texture: "logo" }), dictionary: buildTextures("logo", "other") };
    const added = addCustomModel({ model: 20001, base: 92 }, files, addCustomModel({ model: -2000, base: 1502 }, files, EMPTY_GAME_CACHE).cache);
    const object = await loadModel(buildGame(), -2000, added.cache);
    const skin = await loadModel(buildGame(), 20001, added.cache);

    expect(object.model.subject).toMatchObject({ kind: EPreviewKind.OBJECT, model: -2000 });
    expect(object.model.source?.bounds?.radius).toBe(5);
    expect(listTextures(object)).toEqual([["logo"]]);
    expect(skin.model.subject).toMatchObject({ kind: EPreviewKind.SKIN, model: 20001 });
    expect(skin.model.source?.animation?.[0]?.boneId).toBe(9);
    expect([...object.problems, ...skin.problems]).toEqual([]);
  });

  it("should not look for the bounds of the base of a custom object that brings its own", async () => {
    const files = { model: buildModel({ customCollision: buildCollision({ name: "samp", radius: 7 }) }), dictionary: buildTextures() };
    const { cache } = await loadModel(buildGame(), -2000, addCustomModel({ model: -2000, base: 1500 }, files, EMPTY_GAME_CACHE).cache);

    expect(cache.models.bounds.size).toBe(0);
  });

  it("should read a model once, and give what was wrong with it again", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({ "data/handling.cfg": null }, readings);
    const first = await loadModel(folder, 400, EMPTY_GAME_CACHE);
    const count = readings.length;
    const second = await loadModel(folder, 400, first.cache);

    expect(readings.length).toBe(count);
    expect(second.model).toBe(first.model);
    expect(second.cache).toBe(first.cache);
    expect(listProblems(first)).toEqual([[EGameProblemCode.MISSING_FILE, "data/handling.cfg"]]);
    expect(second.problems).toEqual(first.problems);
  });

  it("should give no source for a model whose file is missing or is none the game reads, and say why", async () => {
    const missing = await loadModel(buildGame({ "models/gta3.img": {} }), 1501, EMPTY_GAME_CACHE);
    const broken = await loadModel(buildGame({ "models/gta3.img": { "bush.dff": new Uint8Array(100) } }), 1501, EMPTY_GAME_CACHE);

    expect([missing.model.source, broken.model.source]).toEqual([null, null]);
    expect(listProblems(missing)).toEqual([[EGameProblemCode.MISSING_FILE, "models/gta3.img"]]);
    expect(listProblems(broken)).toEqual([[EGameProblemCode.INVALID_MODEL, "models/gta3.img/bush.dff"]]);
    expect(broken.problems[0]?.message).toContain("models/gta3.img/bush.dff is not a model the game reads. ");
  });

  it("should say of the player that the game puts him together, and look for no file", async () => {
    const loaded = await loadModel(buildGame(), 0, EMPTY_GAME_CACHE);

    expect(loaded.model.source).toBeNull();
    expect(loaded.problems.map(problem => problem.message)).toEqual(["Model 0 has no model file. The game puts the player together from body parts and clothes, which the editor does not."]);
  });

  it("should draw a model whose other files are missing with what there is, and say what is missing", async () => {
    const { "wagon.txd": _, ...archive } = GAME_FILES["models/gta3.img"] as Readonly<Record<string, Uint8Array>>;
    const vehicle = await loadModel(buildGame({ "models/gta3.img": archive, "models/generic/vehicle.txd": null, "data/handling.cfg": null, "data/carcols.dat": null }), 400, EMPTY_GAME_CACHE);
    const skin = await loadModel(buildGame({ "anim/ped.ifp": null }), 7, EMPTY_GAME_CACHE);

    expect(listTextures(vehicle)).toEqual([[], []]);
    expect(vehicle.model.source).toMatchObject({ handling: null, paint: null });
    expect(listProblems(vehicle)).toEqual([[EGameProblemCode.MISSING_FILE, "models/generic/vehicle.txd"], [EGameProblemCode.MISSING_FILE, "models/gta3.img"], [EGameProblemCode.MISSING_FILE, "data/handling.cfg"]]);
    expect(vehicle.model.paintProblems.map(problem => problem.path)).toEqual(["data/carcols.dat"]);
    expect(skin.model.source?.animation).toBeNull();
    expect(listProblems(skin)).toEqual([[EGameProblemCode.MISSING_FILE, "anim/ped.ifp"]]);
  });

  it("should take a dictionary the game cannot read for one that is not there, and say so", async () => {
    const archive = { ...GAME_FILES["models/gta3.img"], "plants.txd": new Uint8Array(50) };
    const loaded = await loadModel(buildGame({ "models/gta3.img": archive }), 1501, EMPTY_GAME_CACHE);

    expect(listTextures(loaded)).toEqual([[]]);
    expect(listProblems(loaded)).toEqual([[EGameProblemCode.INVALID_DICTIONARY, "models/gta3.img/plants.txd"]]);
  });

  it("should keep the models that were read last, and those in use whatever the limit", async () => {
    const folder = buildGame();
    const numbers = Array.from({ length: MAX_KEPT_MODELS + 2 }, (_, index) => 30000 - index);
    const read = async (inUse?: ReadonlySet<number>): Promise<ReadonlyArray<number>> => {
      let cache: IGameCache = EMPTY_GAME_CACHE;

      for (const number of numbers) {
        ({ cache } = await loadModel(folder, number, cache, inUse));
      }

      return Array.from(cache.models.models.keys());
    };

    expect(await read()).toEqual(numbers.slice(2));
    expect(await read(new Set([30000]))).toEqual([30000, ...numbers.slice(3)]);
    expect(await read(new Set(numbers))).toEqual(numbers);
  });
});
