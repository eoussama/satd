import type { TFontSheet } from "@satd/fonts";
import type { IRectangle, TButton, TCommand } from "@satd/layout";

import { APPROXIMATE_FONT_DATA, EFontSheet, getGlyphQuad } from "@satd/fonts";
import { buildDisplayList, EButton, ECommandKind, parseSpriteName } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { DEFAULT_GAME_STATE } from "@satd/preview";
import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { addCustomModel } from "../../src/helpers/custom.helper.ts";
import { findGameFolder } from "../../src/helpers/folder.helper.ts";
import { getScreenNeeds, loadTextures } from "../../src/helpers/screen.helper.ts";
import { buildList, buildPreview } from "../builders/command.builder.ts";
import { buildDictionary, buildDxt3Block, buildTexture } from "../builders/dictionary.builder.ts";
import { buildFile } from "../builders/file.builder.ts";
import { buildGame as buildModelGame } from "../builders/game.builder.ts";
import { buildModel } from "../builders/model.builder.ts";



/**
 * @description
 * The rectangle every test command paints, since what a list reads does not depend on where it paints
 */
const RECTANGLE: IRectangle = { left: 0, top: 0, right: 8, bottom: 8 };

/**
 * @description
 * Make the command of a box
 *
 * @returns The command
 */
function box(): TCommand {
  return { kind: ECommandKind.RECTANGLE, textdrawId: "box", rectangle: RECTANGLE, color: 0x000000FF };
}

/**
 * @description
 * Make the command of a glyph
 *
 * @param sheet - The sheet the glyph is cut from
 * @returns The command
 */
function glyph(sheet: TFontSheet): TCommand {
  return { kind: ECommandKind.GLYPH, textdrawId: "text", rectangle: RECTANGLE, sheet, texture: getGlyphQuad(33), color: 0xFFFFFFFF };
}

/**
 * @description
 * Make the command of a button
 *
 * @param button - The button
 * @returns The command
 */
function button(button: TButton): TCommand {
  return { kind: ECommandKind.BUTTON, textdrawId: "text", rectangle: RECTANGLE, button, color: 0xFFFFFFFF };
}

/**
 * @description
 * Make the command of a sprite
 *
 * @param text - The text of the sprite, a library, a colon and a texture
 * @returns The command
 */
function sprite(text: string): TCommand {
  const name = parseSpriteName(text) ?? { library: "", texture: "", dictionary: "", source: 3 };

  return { kind: ECommandKind.SPRITE, textdrawId: text, rectangle: RECTANGLE, name, color: 0xFFFFFFFF };
}

/**
 * @description
 * A dictionary with one texture of 4 by 4 and one alpha
 *
 * @param name - The name of the texture
 * @param alpha - The alpha of its pixels, from 0 to 15
 * @returns The bytes of the file
 */
function one(name: string, alpha: number): Uint8Array {
  return buildDictionary([buildTexture({ name, level: buildDxt3Block(alpha) })]);
}

/**
 * @description
 * The fonts.txd of the test game
 */
const FONTS = buildDictionary([buildTexture({ name: "font2", level: buildDxt3Block(15) }), buildTexture({ name: "font1", level: buildDxt3Block(13) })]);

/**
 * @description
 * The pcbtns.txd of the test game: the four pictures, each with an alpha of its own
 */
const BUTTONS = buildDictionary(["up", "down", "left", "right"].map((name, index) => buildTexture({ name, level: buildDxt3Block(index + 1) })));

/**
 * @description
 * Build the listing of the test game, which adds the path of a file to a list each time it is read
 *
 * @param reads - The list the reads are added to
 * @returns The files of the game
 */
function buildGame(reads: Array<string> = []): ReturnType<typeof findGameFolder> {
  return findGameFolder([
    buildFile("models/fonts.txd", FONTS, reads),
    buildFile("models/pcbtns.txd", BUTTONS, reads),
    buildFile("models/hud.txd", buildDictionary([buildTexture({ name: "radardisc", level: buildDxt3Block(5) }), buildTexture({ name: "fist", level: buildDxt3Block(6) })]), reads),
    buildFile("models/txd/LD_SPAC.txd", one("white", 7), reads),
    buildFile("models/txd/ld_beat.txd", one("up", 8), reads),
    buildFile("SAMP/samaps.txd", one("map", 9), reads),
  ]);
}

describe("getScreenNeeds", () => {
  it("should need nothing for a list that paints nothing", () => {
    expect(getScreenNeeds(buildList())).toEqual({ sheets: [], libraries: [], sprites: [], buttons: [] });
  });

  it("should need no texture for a box or a model preview", () => {
    expect(getScreenNeeds(buildList(box(), buildPreview(400)))).toEqual({ sheets: [], libraries: [], sprites: [], buttons: [] });
  });

  it("should need the sheet of each glyph once, in the order the list first uses them", () => {
    expect(getScreenNeeds(buildList(glyph(EFontSheet.FONT2), glyph(EFontSheet.FONT2), glyph(EFontSheet.FONT1), glyph(EFontSheet.FONT2))).sheets).toEqual([EFontSheet.FONT2, EFontSheet.FONT1]);
    expect(getScreenNeeds(buildList(glyph(EFontSheet.FONT1))).sheets).toEqual([EFontSheet.FONT1]);
  });

  it("should need the texture of each sprite once, with its library", () => {
    const needs = getScreenNeeds(buildList(sprite("hud:radardisc"), sprite("LD_SPAC:white"), sprite("hud:radardisc"), sprite("hud:fist")));

    expect(needs.sprites).toEqual([parseSpriteName("hud:radardisc"), parseSpriteName("LD_SPAC:white"), parseSpriteName("hud:fist")]);
    expect(needs.libraries).toEqual(["hud", "LD_SPAC"]);
  });

  it("should take two sprites that are written differently for two, since a paint looks each up as it is written", () => {
    const needs = getScreenNeeds(buildList(sprite("LD_SPAC:white"), sprite("ld_spac:white"), sprite("LD_SPAC:WHITE")));

    expect(needs.sprites.map(name => `${name.library}:${name.texture}`)).toEqual(["LD_SPAC:white", "ld_spac:white", "LD_SPAC:WHITE"]);
    expect(needs.libraries).toEqual(["LD_SPAC", "ld_spac"]);
  });

  it("should need the buttons the game has a picture of, each once", () => {
    expect(getScreenNeeds(buildList(button(EButton.DOWN), button(EButton.UP), button(EButton.DOWN), button(EButton.LEFT), button(EButton.RIGHT))).buttons).toEqual([EButton.DOWN, EButton.UP, EButton.LEFT, EButton.RIGHT]);
  });

  it("should need no texture for a button the game draws as a plain square", () => {
    const others = Object.values(EButton).filter(entry => entry > EButton.RIGHT);

    expect(others.length).toBe(10);
    expect(getScreenNeeds(buildList(...others.map(button))).buttons).toEqual([]);
  });

  it("should need for a list the layout builds, whose glyphs come in runs, what its commands need", () => {
    const list = buildDisplayList([
      createTextDraw({ id: "a", name: "a", text: "Some ~r~words", font: EFont.MENU }),
      createTextDraw({ id: "b", name: "b", text: "Up ~u~", outline: 1 }),
      createTextDraw({ id: "c", name: "c", text: "hud:radardisc", font: EFont.SPRITE }),
      createTextDraw({ id: "d", name: "d", text: "_", useBox: true }),
    ], APPROXIMATE_FONT_DATA, { width: 640, height: 448 });

    expect(getScreenNeeds(list)).toEqual({ sheets: [EFontSheet.FONT2, EFontSheet.FONT1], libraries: ["hud"], sprites: [parseSpriteName("hud:radardisc")], buttons: [EButton.UP] });
    expect(getScreenNeeds(list)).toEqual(getScreenNeeds(buildList(...list.commands)));
  });
});

describe("loadTextures", () => {
  it("should read every texture a list needs, each under what a paint looks it up by", async () => {
    const list = buildList(box(), glyph(EFontSheet.FONT1), glyph(EFontSheet.FONT2), sprite("hud:radardisc"), sprite("LD_SPAC:white"), sprite("samaps:map"), button(EButton.UP), button(EButton.RIGHT), button(EButton.CROSS));
    const loaded = await loadTextures(buildGame(), list);

    expect(loaded.problems).toEqual([]);
    expect(Array.from(loaded.textures.sheets, ([name, sheet]) => [name, sheet.alpha[0]])).toEqual([[EFontSheet.FONT1, 221], [EFontSheet.FONT2, 255]]);
    expect(Array.from(loaded.textures.sprites, ([key, picture]) => [key, picture.pixels[3], picture.hasAlpha])).toEqual([["hud:radardisc", 85, true], ["LD_SPAC:white", 119, true], ["samaps:map", 153, true]]);
    expect(Array.from(loaded.textures.buttons, ([key, picture]) => [key, picture.pixels[3]])).toEqual([[EButton.UP, 17], [EButton.RIGHT, 68]]);
  });

  it("should render the previews of a list with the rest, each under the id of its TextDraw, and tell of each problem once", async () => {
    const folder = buildModelGame({ "models/hud.txd": one("fist", 6), "data/handling.cfg": null });
    const loaded = await loadTextures(folder, buildList(buildPreview(400, {}, "a"), sprite("hud:fist"), buildPreview(400, { zoom: 2 }, "b"), buildPreview(320, {}, "c")));

    expect(Array.from(loaded.textures.previews.keys())).toEqual(["a", "b"]);
    expect(loaded.textures.previews.get("a")).toMatchObject({ width: 256, height: 256 });
    expect(Array.from(loaded.textures.sprites.keys())).toEqual(["hud:fist"]);
    expect(Array.from(loaded.issues, ([id, issues]) => [id, issues.map(issue => issue.problem)])).toEqual([["a", ["missing-handling"]], ["b", ["missing-handling"]], ["c", ["not-rendered"]]]);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_FILE, path: "data/handling.cfg", message: "data/handling.cfg is not in the game folder." }]);
  });

  it("should render the previews again for another state of the game", async () => {
    const folder = buildModelGame();
    const list = buildList(buildPreview(400));
    const day = await loadTextures(folder, list);
    const night = await loadTextures(folder, list, day.cache, { ...DEFAULT_GAME_STATE, night: 1 });

    expect(night.textures.previews.get("400")).not.toBe(day.textures.previews.get("400"));
    expect(night.cache.models.previews.size).toBe(2);
  });

  it("should take a sprite from the dictionary of a custom model", async () => {
    const files = { model: buildModel(), dictionary: one("logo", 3) };
    const { textures } = await loadTextures(null, buildList(sprite("mdl-2000:logo")), addCustomModel({ model: -2000, base: 1500 }, files, EMPTY_GAME_CACHE).cache);

    expect(textures.sprites.get("mdl-2000:logo")?.pixels[3]).toBe(51);
  });

  it("should take the sprites of a library from the dictionary of a model, and tell of each texture it lacks", async () => {
    const { textures, problems } = await loadTextures(buildModelGame(), buildList(sprite("woods:none"), sprite("woods:wood"), sprite("WOODS:Bark")));

    expect(Array.from(textures.sprites.keys())).toEqual(["woods:wood", "WOODS:Bark"]);
    expect(problems.map(problem => problem.message)).toEqual(["models/gta3.img/woods.txd has no texture named none."]);
  });

  it("should read nothing for a list that needs nothing", async () => {
    const reads: Array<string> = [];
    const loaded = await loadTextures(buildGame(reads), buildList(box(), button(EButton.TRIANGLE)));

    expect(reads).toEqual([]);
    expect(loaded.textures).toEqual({ sheets: new Map(), sprites: new Map(), previews: new Map(), buttons: new Map() });
    expect(loaded.cache).toBe(EMPTY_GAME_CACHE);
    expect(loaded.problems).toEqual([]);
  });

  it("should read only the files a list needs, each once", async () => {
    const reads: Array<string> = [];

    await loadTextures(buildGame(reads), buildList(sprite("hud:radardisc"), sprite("hud:fist"), sprite("HUD:Fist"), glyph(EFontSheet.FONT1), glyph(EFontSheet.FONT1)));

    expect(reads).toEqual(["models/fonts.txd", "models/hud.txd"]);
  });

  it("should decode only the sheet a list needs", async () => {
    const loaded = await loadTextures(buildGame(), buildList(glyph(EFontSheet.FONT2)));

    expect(Array.from(loaded.textures.sheets.keys())).toEqual([EFontSheet.FONT2]);
    expect(Array.from(loaded.cache.sheets.keys())).toEqual([EFontSheet.FONT2]);
  });

  it("should give one picture to two sprites that the game finds one texture for", async () => {
    const { textures } = await loadTextures(buildGame(), buildList(sprite("LD_SPAC:white"), sprite("ld_spac:WHITE"), sprite("HUD:fist"), sprite("hud:fist")));

    expect(Array.from(textures.sprites.keys())).toEqual(["LD_SPAC:white", "ld_spac:WHITE", "HUD:fist", "hud:fist"]);
    expect(textures.sprites.get("ld_spac:WHITE")).toBe(textures.sprites.get("LD_SPAC:white"));
    expect(textures.sprites.get("hud:fist")).toBe(textures.sprites.get("HUD:fist"));
  });

  it("should read only what was not read before, and give the same pictures back", async () => {
    const reads: Array<string> = [];
    const folder = buildGame(reads);
    const first = await loadTextures(folder, buildList(glyph(EFontSheet.FONT1), sprite("hud:radardisc"), button(EButton.UP)));
    const second = await loadTextures(folder, buildList(glyph(EFontSheet.FONT1), glyph(EFontSheet.FONT2), sprite("hud:radardisc"), sprite("hud:fist"), sprite("LD_SPAC:white"), button(EButton.UP), button(EButton.DOWN)), first.cache);

    expect(reads).toEqual(["models/fonts.txd", "models/hud.txd", "models/pcbtns.txd", "models/txd/LD_SPAC.txd"]);
    expect(second.textures.sheets.get(EFontSheet.FONT1)).toBe(first.textures.sheets.get(EFontSheet.FONT1));
    expect(second.textures.sprites.get("hud:radardisc")).toBe(first.textures.sprites.get("hud:radardisc"));
    expect(second.textures.buttons.get(EButton.UP)).toBe(first.textures.buttons.get(EButton.UP));
    expect(second.textures.sheets.size).toBe(2);
    expect(second.textures.sprites.size).toBe(3);
    expect(second.textures.buttons.size).toBe(2);
  });

  it("should read nothing and change nothing for a screen that needs nothing new", async () => {
    const reads: Array<string> = [];
    const folder = buildGame(reads);
    const list = buildList(glyph(EFontSheet.FONT1), glyph(EFontSheet.FONT2), sprite("hud:radardisc"), button(EButton.LEFT));
    const first = await loadTextures(folder, list);
    const second = await loadTextures(folder, list, first.cache);

    expect(reads).toEqual(["models/fonts.txd", "models/hud.txd", "models/pcbtns.txd"]);
    expect(second.cache).toBe(first.cache);
    expect(second.textures).toEqual(first.textures);
  });

  it("should give the textures of a screen from what was read, with no folder", async () => {
    const list = buildList(glyph(EFontSheet.FONT2), sprite("LD_SPAC:white"), button(EButton.DOWN));
    const first = await loadTextures(buildGame(), list);
    const second = await loadTextures(null, list, first.cache);

    expect(second.problems).toEqual([]);
    expect(second.textures).toEqual(first.textures);
  });

  it("should leave out what cannot be read, give a problem for it, and read the rest all the same", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", one("radardisc", 5)), buildFile("models/txd/ld_spac.txd", [1, 2, 3]), buildFile("models/gta3.img")]);
    const list = buildList(glyph(EFontSheet.FONT1), sprite("hud:radardisc"), sprite("hud:nothing"), sprite("LD_SPAC:white"), sprite("ld_none:x"), button(EButton.UP));
    const loaded = await loadTextures(folder, list);

    expect(Array.from(loaded.textures.sprites.keys())).toEqual(["hud:radardisc"]);
    expect(loaded.textures.sheets.size).toBe(0);
    expect(loaded.textures.buttons.size).toBe(0);
    expect(loaded.problems.map(problem => [problem.code, problem.path])).toEqual([
      [EGameProblemCode.MISSING_FILE, "models/fonts.txd"],
      [EGameProblemCode.MISSING_TEXTURE, "models/hud.txd"],
      [EGameProblemCode.INVALID_DICTIONARY, "models/txd/LD_SPAC.txd"],
      [EGameProblemCode.MISSING_FILE, "models/txd/ld_none.txd"],
      [EGameProblemCode.MISSING_FILE, "models/pcbtns.txd"],
    ]);
  });

  it("should give a problem once, however many TextDraws it keeps from being drawn and however they write its library", async () => {
    const folder = findGameFolder([buildFile("models/hud.txd", one("radardisc", 5))]);
    const list = buildList(sprite("LD_SPAC:white"), sprite("LD_SPAC:black"), sprite("ld_spac:white"), button(EButton.UP), button(EButton.DOWN), button(EButton.LEFT), sprite("hud:a"), sprite("hud:a"), sprite("hud:b"));
    const loaded = await loadTextures(folder, list);

    expect(loaded.problems).toEqual([
      { code: EGameProblemCode.MISSING_FILE, path: "models/txd/LD_SPAC.txd", message: "models/txd/LD_SPAC.txd is not in the game folder." },
      { code: EGameProblemCode.MISSING_TEXTURE, path: "models/hud.txd", message: "models/hud.txd has no texture named a." },
      { code: EGameProblemCode.MISSING_TEXTURE, path: "models/hud.txd", message: "models/hud.txd has no texture named b." },
      { code: EGameProblemCode.MISSING_FILE, path: "models/pcbtns.txd", message: "models/pcbtns.txd is not in the game folder." },
    ]);
  });

  it("should try a dictionary that cannot be read once in a reading, however many pictures the screen takes from it", async () => {
    const attempts: Array<string> = [];
    const folder = findGameFolder(["models/txd/ld_beat.txd", "models/pcbtns.txd"].map(path => ({
      path,
      size: 1,
      read: async () => {
        attempts.push(path);

        throw new Error("Busy.");
      },
    })));
    const list = buildList(sprite("ld_beat:up"), sprite("LD_BEAT:down"), sprite("ld_beat:left"), button(EButton.UP), button(EButton.DOWN), button(EButton.LEFT));
    const first = await loadTextures(folder, list);
    const second = await loadTextures(folder, list, first.cache);

    expect(first.problems.map(problem => [problem.code, problem.path])).toEqual([
      [EGameProblemCode.UNREADABLE_FILE, "models/txd/ld_beat.txd"],
      [EGameProblemCode.UNREADABLE_FILE, "models/pcbtns.txd"],
    ]);
    expect(first.textures.sprites.size + first.textures.buttons.size).toBe(0);
    expect(attempts).toEqual(["models/txd/ld_beat.txd", "models/pcbtns.txd", "models/txd/ld_beat.txd", "models/pcbtns.txd"]);
    expect(second.problems).toEqual(first.problems);
  });

  it("should walk the headers of a dictionary the game cannot read once in a reading, and still tell of each texture a sound one lacks", async () => {
    const broken = buildDictionary([buildTexture({ name: "up" }), buildTexture({ name: "torn", width: 0 })]);
    const folder = findGameFolder([buildFile("models/txd/ld_beat.txd", broken), buildFile("models/hud.txd", one("fist", 6))]);
    const loaded = await loadTextures(folder, buildList(sprite("ld_beat:up"), sprite("ld_beat:down"), sprite("hud:fist"), sprite("hud:nothing"), sprite("hud:nobody")));

    expect(Array.from(loaded.textures.sprites.keys())).toEqual(["hud:fist"]);
    expect(loaded.problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_DICTIONARY, EGameProblemCode.MISSING_TEXTURE, EGameProblemCode.MISSING_TEXTURE]);
  });

  it("should give the sheet a dictionary has and a problem for the one it lacks", async () => {
    const folder = findGameFolder([buildFile("models/fonts.txd", one("font1", 3))]);
    const loaded = await loadTextures(folder, buildList(glyph(EFontSheet.FONT1), glyph(EFontSheet.FONT2)));

    expect(Array.from(loaded.textures.sheets.keys())).toEqual([EFontSheet.FONT1]);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_TEXTURE, path: "models/fonts.txd", message: "models/fonts.txd has no texture named font2." }]);
  });

  it("should give the buttons a dictionary has and a problem for each it lacks", async () => {
    const folder = findGameFolder([buildFile("models/pcbtns.txd", one("LEFT", 3))]);
    const loaded = await loadTextures(folder, buildList(button(EButton.LEFT), button(EButton.RIGHT)));

    expect(Array.from(loaded.textures.buttons.keys())).toEqual([EButton.LEFT]);
    expect(loaded.problems).toEqual([{ code: EGameProblemCode.MISSING_TEXTURE, path: "models/pcbtns.txd", message: "models/pcbtns.txd has no texture named right." }]);
  });

  it("should take the picture of a button from the dictionary of the buttons, not from a library that has a texture of its name", async () => {
    const { textures } = await loadTextures(buildGame(), buildList(sprite("ld_beat:up"), button(EButton.UP)));

    expect(textures.sprites.get("ld_beat:up")?.pixels[3]).toBe(136);
    expect(textures.buttons.get(EButton.UP)?.pixels[3]).toBe(17);
  });
});
