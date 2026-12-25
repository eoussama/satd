import type { IPicture } from "@satd/raster";

import type { TReading } from "../builders/game.builder.ts";

import { ECommandKind } from "@satd/layout";
import { DEFAULT_GAME_STATE, EPreviewProblem } from "@satd/preview";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { MAX_KEPT_PREVIEWS } from "../../src/consts/model.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { listPreviews, loadPreview, loadPreviews } from "../../src/helpers/preview.helper.ts";
import { buildList, buildPreview } from "../builders/command.builder.ts";
import { buildGame } from "../builders/game.builder.ts";



/**
 * @description
 * Read the pixel in the middle of a picture
 *
 * @param picture - The picture
 * @returns Its red, its green, its blue and its alpha, none when there is no picture
 */
function readMiddle(picture: IPicture | null): ReadonlyArray<number> {
  const offset = (128 * 256 + 128) * 4;

  return Array.from(picture?.pixels.subarray(offset, offset + 4) ?? []);
}

describe("listPreviews", () => {
  it("should list the previews of a screen in the order they are painted, and nothing else", () => {
    const [first, second] = [buildPreview(400), buildPreview(7)];

    expect(listPreviews(buildList(first, { kind: ECommandKind.RECTANGLE, textdrawId: "box", rectangle: first.rectangle, color: 0 }, second))).toEqual([first, second]);
  });
});

describe("loadPreview", () => {
  it("should render an object with its texture before the background color", async () => {
    const { picture, issues, problems } = await loadPreview(buildGame(), buildPreview(1500, {}, "a", 0x10203040));

    expect(picture).toMatchObject({ width: 256, height: 256 });
    expect(readMiddle(picture)).toEqual([255, 0, 0, 255]);
    expect(Array.from(picture?.pixels.subarray(0, 4) ?? [])).toEqual([0x10, 0x20, 0x30, 0x40]);
    expect(issues).toEqual([]);
    expect(problems).toEqual([]);
  });

  it("should ask for no more of the archives than their directories, the files of the model and the collision files", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({}, readings);
    const { cache } = await loadPreview(folder, buildPreview(1500));
    const ofArchives = readings.filter(([path]) => path.endsWith(".img"));
    const whole = Array.from(folder.files.values()).filter(file => file.path.endsWith(".img")).reduce((sum, file) => sum + file.size, 0);

    expect(whole).toBeGreaterThan(1_000_000_000);
    expect(ofArchives.reduce((sum, [,, length]) => sum + length, 0)).toBeLessThan(30_000);

    const before = readings.length;

    await loadPreview(folder, buildPreview(1600), cache);

    expect(readings.slice(before)).toEqual([["models/gta3.img", expect.any(Number), 2048], ["models/gta3.img", expect.any(Number), 2048]]);
  });

  it("should read and render nothing for a preview that did not change", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({}, readings);
    const first = await loadPreview(folder, buildPreview(1500));
    const count = readings.length;
    const second = await loadPreview(folder, buildPreview(1500, {}, "another"), first.cache);

    expect(readings.length).toBe(count);
    expect(second.picture).toBe(first.picture);
    expect(second.cache).toBe(first.cache);
  });

  it("should render a preview again when anything its picture depends on changes, and read nothing for it", async () => {
    const readings: Array<TReading> = [];
    const folder = buildGame({}, readings);
    const first = await loadPreview(folder, buildPreview(400));
    const count = readings.length;
    const looks = [{ rotation: { x: 1, y: 0, z: 0 } }, { rotation: { x: 0, y: 1, z: 0 } }, { rotation: { x: 0, y: 0, z: 1 } }, { zoom: 2 }, { vehicleColors: [1, 2] as const }];

    for (const command of [...looks.map(look => buildPreview(400, look)), buildPreview(400, {}, "400", 0xFF0000FF)]) {
      const { picture, cache } = await loadPreview(folder, command, first.cache);

      expect(picture).not.toBe(first.picture);
      expect(cache.models.previews.size).toBe(2);
    }

    for (const state of [{ ...DEFAULT_GAME_STATE, sun: 1 }, { ...DEFAULT_GAME_STATE, night: 1 }, { ...DEFAULT_GAME_STATE, ambient: { red: 1, green: 1, blue: 1 } }, { ...DEFAULT_GAME_STATE, entityAmbient: { red: 0, green: 0, blue: 1 } }]) {
      expect((await loadPreview(folder, buildPreview(400), first.cache, state)).picture).not.toBe(first.picture);
    }

    expect(readings.length).toBe(count);
  });

  it("should give the issues of a preview each time it is asked for", async () => {
    const folder = buildGame({ "data/handling.cfg": null });
    const first = await loadPreview(folder, buildPreview(400));
    const second = await loadPreview(folder, buildPreview(400), first.cache);

    expect(first.issues).toEqual([{ problem: EPreviewProblem.MISSING_HANDLING, subject: "WAGON" }]);
    expect(first.problems.map(problem => problem.path)).toEqual(["data/handling.cfg"]);
    expect(second.issues).toEqual(first.issues);
    expect(second.problems).toEqual(first.problems);
  });

  it("should miss the colors the game gives a vehicle only when the preview does not set both", async () => {
    const folder = buildGame({ "data/carcols.dat": null });

    expect((await loadPreview(folder, buildPreview(400, { vehicleColors: [3, -1] }))).problems.map(problem => problem.path)).toEqual(["data/carcols.dat"]);
    expect((await loadPreview(folder, buildPreview(400, { vehicleColors: [3, 4] }))).problems).toEqual([]);
  });

  it("should give no picture for a number the client never renders, and none for a model whose file is missing", async () => {
    const never = await loadPreview(buildGame(), buildPreview(320));
    const missing = await loadPreview(buildGame({ "models/gta3.img": {} }), buildPreview(1501));

    expect([never.picture, missing.picture]).toEqual([null, null]);
    expect(never.issues).toEqual([{ problem: EPreviewProblem.NOT_RENDERED, subject: "320" }]);
    expect(never.problems).toEqual([]);
    expect(missing.issues).toEqual([{ problem: EPreviewProblem.MISSING_MODEL, subject: "bush" }]);
    expect(missing.problems.map(problem => problem.code)).toEqual([EGameProblemCode.MISSING_FILE]);
  });

  it("should render from the files that were kept when there is no folder", async () => {
    const first = await loadPreview(buildGame(), buildPreview(1500));
    const second = await loadPreview(null, buildPreview(1500), { ...EMPTY_GAME_CACHE, files: first.cache.files });

    expect(second.picture).toEqual(first.picture);
    expect(second.problems).toEqual([]);
  });

  it("should keep the previews that were rendered last", async () => {
    const folder = buildGame();
    let { cache } = await loadPreview(folder, buildPreview(320));

    for (let zoom = 1; zoom <= MAX_KEPT_PREVIEWS; zoom++) {
      ({ cache } = await loadPreview(folder, buildPreview(320, { zoom }), cache));
    }

    expect(cache.models.previews.size).toBe(MAX_KEPT_PREVIEWS);
    expect(Array.from(cache.models.previews.keys(), key => Number(key.split(" ")[4])).slice(0, 2)).toEqual([1, 2]);

    const { cache: next } = await loadPreview(folder, buildPreview(320, { zoom: 0.5 }), cache);

    expect(Array.from(next.models.previews.keys(), key => Number(key.split(" ")[4])).slice(0, 2)).toEqual([2, 3]);
  });
});

describe("loadPreviews", () => {
  it("should give each picture and what is wrong with it under the id of its TextDraw", async () => {
    const commands = [buildPreview(1500, {}, "crate"), buildPreview(1500, {}, "same"), buildPreview(320, {}, "never"), buildPreview(18631, {}, "placeholder")];
    const { previews, issues, problems } = await loadPreviews(buildGame(), commands);

    expect(Array.from(previews.keys())).toEqual(["crate", "same", "placeholder"]);
    expect(previews.get("same")).toBe(previews.get("crate"));
    expect(Array.from(issues)).toEqual([["never", [{ problem: EPreviewProblem.NOT_RENDERED, subject: "320" }]]]);
    expect(problems).toEqual([]);
  });

  it("should render nothing the second time, however many previews there are", async () => {
    const folder = buildGame();
    const commands = Array.from({ length: MAX_KEPT_PREVIEWS + 5 }, (_, index) => buildPreview(320, { zoom: index + 1 }, String(index)));
    const first = await loadPreviews(folder, commands);
    const second = await loadPreviews(folder, commands, first.cache);

    expect(first.cache.models.previews.size).toBe(MAX_KEPT_PREVIEWS + 5);
    expect(second.cache).toBe(first.cache);
  });
});
