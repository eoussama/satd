import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IGameProblem } from "@satd/game";

import type { TGameReading } from "../../enums/game-reading.enum.ts";
import type { IGameProgress, IGameReport, IGameTally } from "../game.type.ts";



/**
 * @description
 * The state of what the editor knows of the user's game: what it read of the game's own files, in this browser.
 * The editor ships nothing of the game's, so until the user hands it their game folder it lays text out
 * with widths that stand in for the game's, and draws in outline.
 */
export interface IGameState {

  /**
   * @description
   * The widths of the glyphs text is laid out with: those of the user's own data/fonts.dat once it was read,
   * and until then the ones that stand in for them, which give a text another width than the game does
   */
  data: IFontData;

  /**
   * @description
   * What is known of the user's game: what was found of each thing the editor reads, and what is wrong with any of it.
   * It is null while no file of the game is known.
   */
  game: TNullable<IGameReport>;

  /**
   * @description
   * How far the reading of a folder is, or null while none is being read
   */
  reading: TNullable<IGameProgress>;

  /**
   * @description
   * Why the last reading gave nothing, in words to show a user, or null when it gave something or none was tried
   */
  failure: TNullable<string>;

  /**
   * @description
   * What the folder the user is being asked for is read for: over what is kept, or in place of it.
   * It is null while the user is not asked for a folder that way: the first folder needs no asking about.
   */
  asking: TNullable<TGameReading>;

  /**
   * @description
   * Whether the browser keeps a handle of the game's folder, with which the folder is read again without being picked again
   */
  hasFolder: boolean;

  /**
   * @description
   * A count that goes up each time textures of the game arrive or are let go of.
   * What paints with them paints again when it does.
   */
  revision: number;

  /**
   * @description
   * Take note that a folder is being read from now on, and let go of why the last reading gave nothing
   */
  begin: () => void;

  /**
   * @description
   * Take how far the reading is
   *
   * @param progress - How many files were read of how many, and which is being read
   */
  advance: (progress: IGameProgress) => void;

  /**
   * @description
   * Take what is known of the game from now on, which ends a reading. Text is laid out with its widths from then on,
   * or with the ones that stand in for them when it has none. The widths in force stay the very same when they say the same.
   *
   * @param game - What is known of the game, or null when nothing is anymore
   */
  take: (game: TNullable<IGameReport>) => void;

  /**
   * @description
   * Take why a reading gave nothing, which ends it and leaves what was known as it was
   *
   * @param message - Why, in words to show a user
   */
  fail: (message: string) => void;

  /**
   * @description
   * Take what turned out to be wrong with files of the game after they were read, beside what is known to be wrong already
   *
   * @param problems - What is wrong with each
   */
  complain: (problems: ReadonlyArray<IGameProblem>) => void;

  /**
   * @description
   * Take what the folder the user is asked for is read for, or that the user is no longer asked
   *
   * @param reading - Over what is kept or in place of it, or null
   */
  ask: (reading: TNullable<TGameReading>) => void;

  /**
   * @description
   * Take whether the browser keeps a handle of the game's folder
   *
   * @param kept - Whether it does
   */
  keepFolder: (kept: boolean) => void;

  /**
   * @description
   * Take note that textures of the game arrived or were let go of
   */
  bump: () => void;

  /**
   * @description
   * Take how much is kept of the game, once files of it were let go of that nothing uses
   *
   * @param tally - How many files there are, and how many bytes they are
   */
  recount: (tally: IGameTally) => void;
}
