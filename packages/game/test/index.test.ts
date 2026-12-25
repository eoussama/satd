import type { IGameFile, IGameFolder, IGamePart, TGamePart } from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as game from "../src/index.ts";
import { buildFile } from "./builders/file.builder.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

describe("the game", () => {
  it("should export its constants, enums and helpers, and nothing else", () => {
    expect(Object.keys(game).sort()).toEqual([
      "BUTTONS_PATH",
      "EGamePart",
      "FONT_DATA_PATH",
      "FONT_SHEETS_PATH",
      "GAME_PART_PATHS",
      "HUD_PATH",
      "LIBRARY_EXTENSION",
      "LIBRARY_FOLDER",
      "MODEL_ARCHIVE_PATHS",
      "PARTICLE_PATH",
      "SAMAPS_PATH",
      "VEHICLE_PREVIEW_PATH",
      "findGameFolder",
      "splitPath",
      "toPathKey",
    ]);
  });

  it("should export its types", () => {
    expectType<IGameFile>();
    expectType<IGameFolder>();
    expectType<IGamePart>();
    expectType<TGamePart>();
  });

  it("should find a game in a listing and tell what it lacks", () => {
    const folder = game.findGameFolder([buildFile("GTA San Andreas\\data\\fonts.dat"), buildFile("GTA San Andreas\\models\\fonts.txd")]);

    expect(folder.root).toBe("GTA San Andreas");
    expect(folder.files.has(game.toPathKey(game.FONT_DATA_PATH))).toBe(true);
    expect(folder.files.has(game.toPathKey(game.FONT_SHEETS_PATH))).toBe(true);
    expect(folder.parts.filter(part => part.message === null).map(part => part.part)).toEqual([game.EGamePart.FONT_DATA, game.EGamePart.FONT_SHEETS]);
  });
});
