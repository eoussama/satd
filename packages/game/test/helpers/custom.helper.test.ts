import { EArchiveEntryKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { addCustomModel, findCustomLibrary, findCustomModel, listCustomModels, removeCustomModel, toCustomPlace } from "../../src/helpers/custom.helper.ts";
import { loadSprite } from "../../src/helpers/picture.helper.ts";
import { loadPreview } from "../../src/helpers/preview.helper.ts";
import { restoreGameCache, storeGameCache } from "../../src/helpers/store.helper.ts";
import { buildPreview } from "../builders/command.builder.ts";
import { buildGame, buildTextures } from "../builders/game.builder.ts";
import { buildModel } from "../builders/model.builder.ts";



/**
 * @description
 * The files of a custom model
 */
const FILES = { model: buildModel(), dictionary: buildTextures("logo") };

describe("addCustomModel", () => {
  it("should keep the two files under the number of the model and that of its base", () => {
    const { cache, problems } = addCustomModel({ model: -2000, base: 1500 }, FILES, EMPTY_GAME_CACHE);

    expect(problems).toEqual([]);
    expect(Array.from(cache.files.keys())).toEqual(["custom/1500/-2000.dff", "custom/1500/-2000.txd"]);
    expect(cache.files.get("custom/1500/-2000.txd")?.bytes).toEqual(FILES.dictionary);
  });

  it("should take every number a server can give one, and no other", () => {
    for (const model of [-1000, -30000, 20001, 30000]) {
      expect(addCustomModel({ model, base: 7 }, FILES, EMPTY_GAME_CACHE).problems).toEqual([]);
    }

    for (const model of [-999, -30001, 20000, 30001, 0, 20001.5]) {
      expect(addCustomModel({ model, base: 7 }, FILES, EMPTY_GAME_CACHE)).toEqual({
        cache: EMPTY_GAME_CACHE,
        problems: [{ code: EGameProblemCode.INVALID_CUSTOM_MODEL, path: null, message: `${model} is not the number of a custom model. A skin has one from 20001 to 30000, and an object one from -1000 to -30000.` }],
      });
    }
  });

  it("should not take a base that is no model of the game", () => {
    for (const base of [-1, 1.5]) {
      expect(addCustomModel({ model: -2000, base }, FILES, EMPTY_GAME_CACHE).problems[0]?.message).toBe(`Custom model -2000 is based on ${base}, which is no model of the game.`);
    }
  });

  it("should take in neither file when one is not one the game reads, and say what is wrong with each", () => {
    const { cache, problems } = addCustomModel({ model: -2000, base: 1500 }, { model: new Uint8Array(5), dictionary: new Uint8Array(3) }, EMPTY_GAME_CACHE);

    expect(cache).toBe(EMPTY_GAME_CACHE);
    expect(problems.map(problem => [problem.code, problem.path])).toEqual([[EGameProblemCode.INVALID_MODEL, "custom/1500/-2000.dff"], [EGameProblemCode.INVALID_DICTIONARY, "custom/1500/-2000.txd"]]);
    expect(addCustomModel({ model: -2000, base: 1500 }, { ...FILES, model: new Uint8Array(5) }, EMPTY_GAME_CACHE).problems.length).toBe(1);
  });

  it("should put a model in the place of the one that had its number, whatever that was based on", async () => {
    const folder = buildGame();
    const first = addCustomModel({ model: -2000, base: 1500 }, { model: buildModel({ color: [10, 20, 30, 255] }), dictionary: buildTextures("old") }, EMPTY_GAME_CACHE);
    const shown = await loadPreview(folder, buildPreview(-2000), (await loadSprite(folder, "mdl-2000", "old", first.cache)).cache);
    const second = addCustomModel({ model: -2000, base: 1600 }, FILES, shown.cache);
    const again = await loadPreview(folder, buildPreview(-2000), second.cache);

    expect(listCustomModels(second.cache)).toEqual([{ model: -2000, base: 1600 }]);
    expect(again.picture?.pixels).not.toEqual(shown.picture?.pixels);
    expect((await loadSprite(folder, "mdl-2000", "old", again.cache)).picture).toBeNull();
    expect((await loadSprite(folder, "mdl-2000", "logo", again.cache)).picture?.width).toBe(4);
  });

  it("should be stored and read back with the rest", () => {
    const { cache } = addCustomModel({ model: 20001, base: 7 }, FILES, EMPTY_GAME_CACHE);

    expect(listCustomModels(restoreGameCache(storeGameCache(cache)).cache)).toEqual([{ model: 20001, base: 7 }]);
  });
});

describe("removeCustomModel", () => {
  it("should let go of the files of the model and of what was made of them, and of nothing else", async () => {
    const folder = buildGame();
    const added = addCustomModel({ model: -2001, base: 1500 }, FILES, addCustomModel({ model: -2000, base: 1500 }, FILES, EMPTY_GAME_CACHE).cache);
    const sprites = await loadSprite(folder, "mdl-2001", "logo", (await loadSprite(folder, "mdl-2000", "logo", added.cache)).cache);
    const shown = await loadPreview(folder, buildPreview(-2001), (await loadPreview(folder, buildPreview(-2000), sprites.cache)).cache);
    const left = removeCustomModel(-2000, shown.cache);

    expect(listCustomModels(left)).toEqual([{ model: -2001, base: 1500 }]);
    expect(Array.from(left.dictionaries.keys())).toEqual(Array.from(shown.cache.dictionaries.keys()).filter(place => !place.includes("-2000")));
    expect(Array.from(left.pictures.keys())).toEqual(["custom/1500/-2001.txd"]);
    expect(Array.from(left.models.models.keys())).toEqual([-2001]);
    expect(Array.from(left.models.previews.values(), preview => preview.model)).toEqual([-2001]);
  });

  it("should leave the client's placeholder to be shown for the number", async () => {
    const folder = buildGame();
    const added = await loadPreview(folder, buildPreview(-2000), addCustomModel({ model: -2000, base: 1500 }, FILES, EMPTY_GAME_CACHE).cache);
    const { cache } = await loadPreview(folder, buildPreview(-2000), removeCustomModel(-2000, added.cache));

    expect(added.cache.models.models.get(-2000)?.subject.model).toBe(-2000);
    expect(cache.models.models.get(-2000)?.subject.model).toBe(18631);
  });
});

describe("the custom models that are at hand", () => {
  const { cache } = addCustomModel({ model: 20001, base: 7 }, FILES, addCustomModel({ model: -2000, base: 1500 }, FILES, EMPTY_GAME_CACHE).cache);

  it("should be listed from the lowest number up, and found by their number", () => {
    expect(listCustomModels(cache)).toEqual([{ model: -2000, base: 1500 }, { model: 20001, base: 7 }]);
    expect(findCustomModel(cache, 20001)).toEqual({ model: 20001, base: 7 });
    expect(findCustomModel(cache, 1500)).toBeNull();
    expect(listCustomModels(EMPTY_GAME_CACHE)).toEqual([]);
  });

  it("should have a place for each of their files", () => {
    expect(toCustomPlace({ model: 20001, base: 7 }, EArchiveEntryKind.MODEL)).toBe("custom/7/20001.dff");
  });

  it("should be found by the library that names their dictionary, the way the client reads the number", () => {
    expect(findCustomLibrary("mdl-2000", cache)?.model).toBe(-2000);
    expect(findCustomLibrary("mdl20001", cache)?.model).toBe(20001);
    expect(findCustomLibrary("mdl-2000x", cache)?.model).toBe(-2000);
    expect(findCustomLibrary("mdl+20001", cache)?.model).toBe(20001);
  });

  it("should not be found by a library that is written otherwise, or that names a model that is not there", () => {
    for (const library of ["MDL-2000", "mdl-2000xy", "mdl", "mdlx", "mdl-2001", "hud"]) {
      expect(findCustomLibrary(library, cache)).toBeNull();
    }
  });
});
