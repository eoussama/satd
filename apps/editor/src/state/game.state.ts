import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IGameProblem } from "@satd/game";

import type { TGameReading } from "../core/enums/game-reading.enum.ts";
import type { IGameProgress, IGameReport, IGameTally } from "../core/types/game.type.ts";
import type { IGameState } from "../core/types/state/game-state.type.ts";

import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { create } from "zustand";



/**
 * @description
 * Check if two sets of glyph widths say the same: every width of every table, the fixed widths and the replacement spaces
 *
 * @param first - A set of widths
 * @param second - Another set of widths
 * @returns True if a text is laid out the same with either, false otherwise
 */
function isSameData(first: IFontData, second: IFontData): boolean {
  return first === second || first.tables.every((table, index) => {
    const other = second.tables[index];

    return other !== undefined
      && table.unproportional === other.unproportional
      && table.replacementSpace === other.replacementSpace
      && table.widths.length === other.widths.length
      && table.widths.every((width, slot) => width === other.widths[slot]);
  });
}

/**
 * @description
 * State management store for what the editor knows of the user's game.
 * It starts knowing nothing of it, with the widths that stand in for the game's.
 */
export const useGameStore = create<IGameState>((set, get) => ({

  /**
   * @description
   * The widths of the glyphs text is laid out with
   */
  data: APPROXIMATE_FONT_DATA,

  /**
   * @description
   * What is known of the user's game, or null while no file of it is known
   */
  game: null,

  /**
   * @description
   * How far the reading of a folder is, or null while none is being read
   */
  reading: null,

  /**
   * @description
   * Why the last reading gave nothing, or null
   */
  failure: null,

  /**
   * @description
   * What the folder the user is being asked for is read for, or null while the user is not asked
   */
  asking: null,

  /**
   * @description
   * Whether the browser keeps a handle of the game's folder
   */
  hasFolder: false,

  /**
   * @description
   * How many times textures of the game arrived or were let go of
   */
  revision: 0,

  /**
   * @description
   * Take note that a folder is being read from now on
   */
  begin(): void {
    set({ reading: { done: 0, total: 0, path: null }, failure: null });
  },

  /**
   * @description
   * Take how far the reading is
   *
   * @param progress - How many files were read of how many, and which is being read
   */
  advance(progress: IGameProgress): void {
    set({ reading: progress });
  },

  /**
   * @description
   * Take what is known of the game from now on
   *
   * @param game - What is known of the game, or null when nothing is anymore
   */
  take(game: TNullable<IGameReport>): void {
    const data = game?.data ?? APPROXIMATE_FONT_DATA;

    set({ game, data: isSameData(data, get().data) ? get().data : data, reading: null, failure: null, asking: null, revision: get().revision + 1 });
  },

  /**
   * @description
   * Take why a reading gave nothing
   *
   * @param message - Why, in words to show a user
   */
  fail(message: string): void {
    set({ reading: null, failure: message });
  },

  /**
   * @description
   * Take what turned out to be wrong with files of the game after they were read
   *
   * @param problems - What is wrong with each
   */
  complain(problems: ReadonlyArray<IGameProblem>): void {
    const { game } = get();

    if (game !== null) {
      set({ game: { ...game, problems: [...game.problems, ...problems] } });
    }
  },

  /**
   * @description
   * Take what the folder the user is asked for is read for
   *
   * @param reading - Over what is kept or in place of it, or null
   */
  ask(reading: TNullable<TGameReading>): void {
    if (reading !== get().asking) {
      set({ asking: reading, failure: null });
    }
  },

  /**
   * @description
   * Take whether the browser keeps a handle of the game's folder
   *
   * @param kept - Whether it does
   */
  keepFolder(kept: boolean): void {
    if (kept !== get().hasFolder) {
      set({ hasFolder: kept });
    }
  },

  /**
   * @description
   * Take note that textures of the game arrived or were let go of
   */
  bump(): void {
    set({ revision: get().revision + 1 });
  },

  /**
   * @description
   * Take how much is kept of the game
   *
   * @param tally - How many files there are, and how many bytes they are
   */
  recount(tally: IGameTally): void {
    const { game } = get();

    if (game !== null) {
      set({ game: { ...game, ...tally } });
    }
  },
}));
