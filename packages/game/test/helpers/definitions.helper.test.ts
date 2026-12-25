import type { TReading } from "../builders/game.builder.ts";

import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { addCustomModel } from "../../src/helpers/custom.helper.ts";
import { loadDefinitions, toLineProblems } from "../../src/helpers/definitions.helper.ts";
import { toLines } from "../builders/bytes.builder.ts";
import { buildGame, buildTextures } from "../builders/game.builder.ts";
import { buildModel } from "../builders/model.builder.ts";



/**
 * @description
 * The files of a custom model
 */
const FILES = { model: buildModel(), dictionary: buildTextures("logo") };

describe("loadDefinitions", () => {
  it("should read the files both lists name and those of SA-MP", async () => {
    const { table, problems } = await loadDefinitions(buildGame());
    const names = [335, 400, 7, 1500, 1600, 18631, 19000].map(model => table.models.get(model)?.modelName);

    expect(names).toEqual(["blade", "wagon", "sailor", "crate", "lamp_on", "NoModelFile", "candle"]);
    expect(table.parents.get("CRATES")).toBe("WOODS");
    expect(problems).toEqual([]);
  });

  it("should read each file once, and nothing the second time", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({}, readings);
    const first = await loadDefinitions(folder);
    const second = await loadDefinitions(folder, first.cache);

    expect(readings.map(([path]) => path)).toEqual(["data/default.dat", "data/gta.dat", "data/default.ide", "data/vehicles.ide", "data/peds.ide", "data/maps/town.ide", "SAMP/samp.ide"]);
    expect(second.table).toBe(first.table);
    expect(second.cache).toBe(first.cache);
  });

  it("should lay what the client declares over the game's own files, and the files of SA-MP over that", async () => {
    const changes = {
      "data/peds.ide": toLines("peds", "290, special01, generic, CIVMALE, STAT_GUY, man", "end"),
      "SAMP/samp.ide": toLines("objs", "19000, candle, candles, 100, 0", "end", "peds", "300, late, late, CIVMALE, STAT_GUY, woman", "end"),
      "SAMP/custom.ide": toLines("objs", "19000, mine, mine, 100, 0", "end"),
    };
    const { table } = await loadDefinitions(buildGame(changes));

    expect(table.models.get(290)?.modelName).toBe("ROSE");
    expect(table.models.get(2)?.modelName).toBe("MACCER");
    expect(table.models.get(300)?.modelName).toBe("late");
    expect(table.models.get(19000)?.modelName).toBe("mine");
  });

  it("should read the three files of the game that the first list names when the list is missing", async () => {
    const { table, problems } = await loadDefinitions(buildGame({ "data/default.dat": null }));

    expect([335, 400, 7].every(model => table.models.has(model))).toBe(true);
    expect(problems).toEqual([]);
  });

  it("should say once which files are missing, and give the models of the others", async () => {
    const { table, problems } = await loadDefinitions(buildGame({ "data/vehicles.ide": null, "data/maps/town.ide": null }));

    expect(table.models.has(400)).toBe(false);
    expect(table.models.has(335)).toBe(true);
    expect(problems).toEqual([{
      code: EGameProblemCode.MISSING_FILE,
      path: "DATA/VEHICLES.IDE",
      message: "DATA/VEHICLES.IDE and 1 more of the files that say what a model number is were not found in the game folder. A model that is declared there cannot be shown.",
    }]);
  });

  it("should say so when there is no folder and nothing was kept", async () => {
    const { table, problems } = await loadDefinitions(null);

    expect(table.models.get(2)?.modelName).toBe("MACCER");
    expect(problems[0]?.message).toBe("data/gta.dat and 3 more of the files that say what a model number is were not kept, and there is no game folder to read from. A model that is declared there cannot be shown.");
    expect((await loadDefinitions(buildGame({ "data/gta.dat": null }))).problems[0]?.message).toBe("data/gta.dat was not found in the game folder. A model that is declared there cannot be shown.");
  });

  it("should say of a file that cannot be read, and of a line that cannot", async () => {
    const folder = buildGame({ "data/peds.ide": toLines("peds", "7, sailor", "8", "end") });
    const files = new Map(folder.files).set("data/gta.dat", { path: "data/gta.dat", size: 9, read: async () => Promise.reject(new Error("Gone")) });
    const { problems } = await loadDefinitions({ ...folder, files });

    expect(problems.map(problem => [problem.code, problem.path])).toEqual([[EGameProblemCode.UNREADABLE_FILE, "data/gta.dat"], [EGameProblemCode.INVALID_LINE, "DATA/PEDS.IDE"]]);
  });

  it("should add the custom models as copies of what they are based on", async () => {
    let cache = EMPTY_GAME_CACHE;

    for (const custom of [{ model: -2000, base: 1500 }, { model: -2001, base: 1600 }, { model: 20001, base: 92 }]) {
      cache = addCustomModel(custom, FILES, cache).cache;
    }

    const { table, problems } = await loadDefinitions(buildGame(), cache);

    expect(table.models.get(-2000)).toEqual({ ...table.models.get(1500), id: -2000, modelName: "-2000", dictionaryName: "-2000" });
    expect(table.models.get(-2001)?.kind).toBe("tobj");
    expect(table.models.get(20001)).toEqual({ kind: "peds", id: 20001, modelName: "20001", dictionaryName: "20001", animationGroup: "skate" });
    expect(problems).toEqual([]);
  });

  it("should add no custom model the client makes nothing of, and say so", async () => {
    let cache = EMPTY_GAME_CACHE;

    for (const custom of [{ model: -2000, base: 7 }, { model: 20001, base: 1500 }, { model: -2002, base: 9999 }]) {
      cache = addCustomModel(custom, FILES, cache).cache;
    }

    const { table, problems } = await loadDefinitions(buildGame(), cache);

    expect([-2000, 20001, -2002].some(model => table.models.has(model))).toBe(false);
    expect(problems.map(problem => problem.message)).toEqual([
      "The client makes no custom model -2002 of 9999. An object has to be based on an object of the map.",
      "The client makes no custom model -2000 of 7. An object has to be based on an object of the map.",
      "The client makes no custom model 20001 of 1500. A skin has to be based on a skin.",
    ]);
  });
});

describe("toLineProblems", () => {
  it("should tell the first of the lines of a file that cannot be read, and how many more there are", () => {
    const first = { line: 3, message: "A line lacks a value" };

    expect(toLineProblems("a.ide", [])).toEqual([]);
    expect(toLineProblems("a.ide", [first])).toEqual([{ code: EGameProblemCode.INVALID_LINE, path: "a.ide", message: "a.ide, line 3: A line lacks a value." }]);
    expect(toLineProblems("a.ide", [first, first, first])[0]?.message).toBe("a.ide, line 3: A line lacks a value. 2 more of its lines cannot be read.");
  });
});
