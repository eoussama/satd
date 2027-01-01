import type { TNullable } from "@eoussama/core";
import type { IFontDataProblem, TFontSheet } from "@satd/fonts";
import type { ISheet } from "@satd/raster";

import type { TGameProblemCode } from "../enums/index.ts";
import type { IGameCache, IGameFolder, IGameProblem, ILoadedFontData, ILoadedFontSheets } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { identifyFonts, toAlphaMap } from "@satd/assets";
import { isStockFontData, parseFontData } from "@satd/fonts";
import { t } from "@satd/language";

import { EMPTY_GAME_CACHE, FONT_DATA_PATH, FONT_SHEETS_PATH } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { decodeNamedTexture, loadDictionary } from "./dictionary.helper.ts";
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
  const place = isNil(problem.line) ? FONT_DATA_PATH : t("game.font.fontdatapathLineLine", { fontDataPath: FONT_DATA_PATH, line: problem.line });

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

/**
 * @description
 * Read font sheets from the models/fonts.txd of a game, each as a paint reads it: the alpha of every texel,
 * and the colors too when the sheet has any that are not white. A sheet is told by its name, in any case,
 * and can have any size. A sheet that was decoded before is not decoded again.
 * A dictionary that is not like the stock one is not refused: it is the user's own, and is told as such.
 * One that lacks a sheet still gives the other, and each sheet that cannot be had comes back as a problem.
 * See "models/fonts.txd" in docs/assets.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param sheets - The sheets to read
 * @param cache - What was read of the game before, nothing when left out
 * @returns The sheets and what the dictionary is next to the stock one, what has been read of the game,
 * and what kept a sheet from being read
 */
export async function loadFontSheets(folder: TNullable<IGameFolder>, sheets: ReadonlyArray<TFontSheet>, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedFontSheets> {
  const loaded = await loadDictionary(folder, FONT_SHEETS_PATH, cache);
  const { dictionary } = loaded;

  if (isNil(dictionary)) {
    return { sheets: new Map(), kind: null, cache: loaded.cache, problems: loaded.problems };
  }

  const decoded = new Map(loaded.cache.sheets);
  const found = new Map<TFontSheet, ISheet>();
  const problems: Array<IGameProblem> = [];

  for (const name of sheets) {
    const kept = decoded.get(name);
    const { value, problems: reasons } = isNil(kept) ? decodeNamedTexture(dictionary, FONT_SHEETS_PATH, name, toAlphaMap) : { value: kept, problems: [] };

    problems.push(...reasons);

    if (!isNil(value)) {
      decoded.set(name, value);
      found.set(name, value);
    }
  }

  return {
    sheets: found,
    kind: identifyFonts(dictionary),
    cache: decoded.size === loaded.cache.sheets.size ? loaded.cache : { ...loaded.cache, sheets: decoded },
    problems,
  };
}
