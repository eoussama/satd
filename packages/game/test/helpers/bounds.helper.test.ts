import type { TNullable } from "@eoussama/core";

import type { IGameFolder } from "../../src/types/game-folder.type.ts";
import type { ILoadedBounds } from "../../src/types/game-load.type.ts";
import type { TGameContent, TReading } from "../builders/game.builder.ts";

import { invariant, isDefined } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { loadArchiveBounds, loadBounds } from "../../src/helpers/bounds.helper.ts";
import { loadDefinitions } from "../../src/helpers/definitions.helper.ts";
import { join, toBytes, toField } from "../builders/bytes.builder.ts";
import { buildGame } from "../builders/game.builder.ts";
import { buildCollision } from "../builders/model.builder.ts";



/**
 * @description
 * Look for the bounds of a model of a game
 *
 * @param folder - The folder of the game
 * @param model - The number of the model
 * @param cache - What was read of the game before
 * @returns What was found
 */
async function find(folder: TNullable<IGameFolder>, model: number, cache = EMPTY_GAME_CACHE): Promise<ILoadedBounds> {
  const { table, cache: read } = await loadDefinitions(folder, cache);
  const definition = table.models.get(model);

  invariant(isDefined(definition), "The test game has no such model");

  return loadBounds(folder, definition, table, read);
}

describe("loadBounds", () => {
  it("should find the bounds of an object in the collision files of the game and in those of SA-MP", async () => {
    expect((await find(buildGame(), 1600)).bounds?.radius).toBe(2);
    expect((await find(buildGame(), 19000)).bounds?.radius).toBe(0.5);
  });

  it("should tell two objects of one name apart by the number a collision model carries", async () => {
    expect((await find(buildGame(), 1500)).bounds?.radius).toBe(3);
    expect((await find(buildGame(), 1502)).bounds?.radius).toBe(5);
  });

  it("should give an object the last collision model of its name, over the files and the archives in the order the game reads them", async () => {
    const lamp = (radius: number): Uint8Array => buildCollision({ name: "lamp_on", radius });
    const read = async (changes: Readonly<Record<string, TGameContent | null>>): Promise<number | undefined> => (await find(buildGame(changes), 1600)).bounds?.radius;

    expect(await read({ "models/gta3.img": { "a.col": join(lamp(1), lamp(2)), "b.col": lamp(3) } })).toBe(3);
    expect(await read({ "models/gta3.img": { "a.col": lamp(1) }, "models/gta_int.img": { "b.col": lamp(4) } })).toBe(4);
    expect(await read({ "models/gta3.img": { "a.col": lamp(1) }, "models/gta_int.img": { "A.COL": lamp(4) } })).toBe(1);
  });

  it("should read the collision files of an archive once, and only when the archives after it have none for the object", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({}, readings);
    const first = await find(folder, 19000);
    const largest = (): number => Math.max(...readings.filter(([path]) => path === "models/gta3.img").map(([,, length]) => length));

    expect(largest()).toBeLessThan(2048);

    const second = await find(folder, 1500, first.cache);
    const count = readings.length;
    const third = await find(folder, 1600, second.cache);

    expect(largest()).toBe(10240);
    expect(third.bounds?.radius).toBe(2);
    expect(readings.length).toBe(count);
  });

  it("should keep the bounds of an archive as a file of it, which holds nothing else and needs no folder", async () => {
    const { cache } = await find(buildGame(), 1500);
    const kept = cache.files.get("models/gta3.img/bounds-of-every-model.col");
    const again = await find(null, 1500, { ...EMPTY_GAME_CACHE, files: cache.files });

    expect(kept?.size).toBe(3 * 72);
    expect(again.bounds?.radius).toBe(3);
    expect(again.problems).toEqual([]);
  });

  it("should give none, and no problem, for an object a whole game has no collision of", async () => {
    expect(await find(buildGame(), 1501)).toMatchObject({ bounds: null, problems: [] });
  });

  it("should say which archives could not be looked in for an object it finds no collision of", async () => {
    const some = await find(buildGame({ "SAMP/SAMPCOL.img": null }), 19000);
    const none = await find(null, 1501, { ...EMPTY_GAME_CACHE, files: (await loadDefinitions(buildGame())).cache.files });

    expect(some.problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "SAMP/SAMPCOL.img", message: "The collision of candle was not found, and SAMP/SAMPCOL.img could not be looked in. It can stand nearer than it does in the game." }]);
    expect(none.problems[0]?.path).toBe("models/gta3.img");
    expect((await find(buildGame({ "SAMP/SAMPCOL.img": null }), 1500)).problems).toEqual([]);
  });

  it("should say of an archive and of a collision file that cannot be read, and read the others", async () => {
    const folder = buildGame({ "SAMP/SAMPCOL.img": new Uint8Array(50), "models/gta3.img": { "bad.col": join(toField("COL3"), toBytes(5, 4)), "good.col": buildCollision({ name: "crate", modelId: 1500, radius: 6 }) } });

    expect((await find(folder, 1500)).bounds?.radius).toBe(6);
    expect((await find(folder, 1501)).problems.map(problem => [problem.code, problem.path])).toEqual([[EGameProblemCode.INVALID_ARCHIVE, "SAMP/SAMPCOL.img"], [EGameProblemCode.INVALID_COLLISION, "models/gta3.img"]]);
  });

  it("should say of a collision file that is not to be had", async () => {
    const folder = buildGame();
    const archive = folder.files.get("models/gta_int.img");

    invariant(isDefined(archive), "The test game has the archive");

    const files = new Map(folder.files).set("models/gta_int.img", { ...archive, read: async (offset = 0, length = 0) => length === 2048 ? Promise.reject(new Error("Gone")) : archive.read(offset, length) });

    expect((await find({ ...folder, files }, 1501)).problems.map(problem => [problem.code, problem.path])).toEqual([[EGameProblemCode.UNREADABLE_FILE, "models/gta_int.img"]]);
  });
});

describe("loadArchiveBounds", () => {
  it("should keep no file of the bounds when a collision file could not be read, and have them whole the next time", async () => {
    const folder = buildGame();
    const archive = folder.files.get("models/gta3.img");

    invariant(isDefined(archive), "The test game has the archive");

    // The collision file of the small game is the one file of the archive that is read at this length.
    const files = new Map(folder.files).set("models/gta3.img", { ...archive, read: async (offset = 0, length = 0) => length === 10_240 ? Promise.reject(new Error("Gone")) : archive.read(offset, length) });
    const first = await find({ ...folder, files }, 1500);
    const next = await find(folder, 1500, { ...EMPTY_GAME_CACHE, files: first.cache.files });

    expect(first.bounds).toBeNull();
    expect(first.cache.files.has("models/gta3.img/bounds-of-every-model.col")).toBe(false);
    expect(next.bounds?.radius).toBe(3);
  });

  it("should keep the bounds that could be read of an archive with a damaged collision file", async () => {
    const folder = buildGame({ "models/gta3.img": { "bad.col": join(toField("COL3"), toBytes(5, 4)), "good.col": buildCollision({ name: "crate", modelId: 1500, radius: 6 }) } });
    const read = await loadArchiveBounds(folder, "models/gta3.img", EMPTY_GAME_CACHE);

    expect(read.files.get("models/gta3.img/bounds-of-every-model.col")?.size).toBe(72);
  });

  it("should add nothing to the files for an archive with no collision files", async () => {
    const read = await loadArchiveBounds(buildGame(), "SAMP/SAMP.img", EMPTY_GAME_CACHE);

    expect(read.models.bounds.get("samp/samp.img")).toEqual({ models: new Map(), problems: [] });
    expect(read.files.size).toBe(0);
    expect(await loadArchiveBounds(null, "SAMP/SAMP.img", read)).toBe(read);
  });
});
