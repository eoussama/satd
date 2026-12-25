import type { TNullable } from "@eoussama/core";
import type { IFontDataProblem } from "@satd/fonts";

import type { TGameProblemCode } from "../enums/index.ts";
import type { IGameCache, IGameFolder, IGameProblem, ILoadedFontData } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { isStockFontData, parseFontData } from "@satd/fonts";

import { EMPTY_GAME_CACHE, FONT_DATA_PATH } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { loadGameFile } from "./file.helper.ts";



/**
 * @description
 * Pass on something the reading of the file of glyph widths found, as a problem of the game
 *
 * @param code - Whether it keeps the file from being used or is only odd
 * @param problem - What was found, and the line it is on if it is on one
 * @returns The problem, which names the file and the line
 */
function toFontDataProblem(code: TGameProblemCode, problem: IFontDataProblem): IGameProblem {
  const place = isNil(problem.line) ? FONT_DATA_PATH : `${FONT_DATA_PATH}, line ${problem.line}`;

  return { code, path: FONT_DATA_PATH, message: `${place}: ${problem.message}.` };
}

/**
 * @description
 * Read the widths of the glyphs from the data/fonts.dat of a game, which text is laid out with.
 * The file is read the way the game reads it and then checked: one the game could not read two whole tables from
 * gives no widths, and everything wrong with it comes back. What is only odd about a file comes back too,
 * with its widths. A file that is not the stock one is not refused: it is the user's own, and is told as such.
 * See "data/fonts.dat" in docs/assets.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param cache - What was read of the game before, nothing when left out
 * @returns The widths and whether they are the stock ones, what has been read of the game, and what is wrong or odd
 */
export async function loadFontData(folder: TNullable<IGameFolder>, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedFontData> {
  const loaded = await loadGameFile(folder, FONT_DATA_PATH, cache);

  if (isNil(loaded.file)) {
    return { data: null, isStock: false, cache: loaded.cache, problems: loaded.problems };
  }

  const [error, parsed] = parseFontData(loaded.file.bytes);

  if (error !== null) {
    return { data: null, isStock: false, cache: loaded.cache, problems: error.problems.map(problem => toFontDataProblem(EGameProblemCode.INVALID_FONT_DATA, problem)) };
  }

  return {
    data: parsed.data,
    isStock: isStockFontData(parsed.data),
    cache: loaded.cache,
    problems: parsed.warnings.map(problem => toFontDataProblem(EGameProblemCode.ODD_FONT_DATA, problem)),
  };
}
