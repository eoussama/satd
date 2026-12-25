import type { ITextDraw } from "@satd/model";
import type { IPawnToken, TAccentStyle } from "@satd/pawn";

import type { ICode, ILineRange } from "../types/code.type.ts";
import type { IExportSettings } from "../types/export.type.ts";
import type { IScript } from "../types/script.type.ts";

import { EScope } from "@satd/model";
import { EAccentStyle, encodeCp1252, exportPawn } from "@satd/pawn";
import { createCode, getLineAt } from "../code/code.helper.ts";
import { toExportOptions } from "./options.helper.ts";



/**
 * @description
 * The two functions that create a TextDraw, under the names both servers have them
 */
const CREATES: ReadonlyArray<string> = ["TextDrawCreate", "CreatePlayerTextDraw"];

/**
 * @description
 * The lines the lines of a TextDraw end before: an empty one, and the end of a function
 */
const ENDS: ReadonlyArray<string> = ["", "}"];

/**
 * @description
 * Check if a piece of exported code is the name of a function that creates a TextDraw, called and its result kept
 *
 * @param tokens - The pieces of the code
 * @param index - Which piece
 * @returns True if a TextDraw is created there, false otherwise
 */
function isCreate(tokens: ReadonlyArray<IPawnToken>, index: number): boolean {
  return CREATES.includes(tokens[index]?.text ?? "") && tokens[index + 1]?.text === "(" && tokens[index - 1]?.text === "=";
}

/**
 * @description
 * Find the lines that create and set each TextDraw in the code that was written of them. The package gives the code whole,
 * and writes the TextDraws in the order it is given them, those of a scope together when they are wrapped in functions.
 * So the creates of the code are the TextDraws, one after the other, and the lines of one go on to the next empty line.
 *
 * @param code - The code
 * @param textdraws - The TextDraws, in the order the code creates them
 * @returns The lines of each TextDraw, by its id
 */
function findPlaces(code: ICode, textdraws: ReadonlyArray<ITextDraw>): Map<string, ILineRange> {
  const { source, starts, tokens } = code;
  const creates = tokens.filter((_, index) => isCreate(tokens, index));
  const isEnd = (line: number): boolean => line >= starts.length || ENDS.includes(source.slice(starts[line], starts[line + 1]).trim());

  return new Map(textdraws.flatMap(({ id }, index) => {
    const create = creates[index];

    if (create === undefined) {
      return [];
    }

    const start = getLineAt(starts, create.start);
    let end = start + 1;

    while (!isEnd(end)) {
      end++;
    }

    return [[id, { start, end }] as const];
  }));
}

/**
 * @description
 * Write TextDraws as Pawn code, the way a project is exported
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @param settings - How the project is exported
 * @returns The code, what could not be written as the TextDraws have it, and where each TextDraw is in the code
 */
export function writeScript(textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings): IScript {
  const { code: source, issues } = exportPawn(textdraws, toExportOptions(settings, textdraws));
  const code = createCode(source);
  const created = settings.pawn.functions
    ? [EScope.GLOBAL, EScope.PLAYER].flatMap(scope => textdraws.filter(textdraw => textdraw.scope === scope))
    : textdraws;

  return { code, issues, places: findPlaces(code, created) };
}

/**
 * @description
 * Make what a file of code holds. Code whose accented letters are written as they are needs a file saved as Windows-1252,
 * where each is the one byte the game is to receive, and is given as those bytes. Any other code is the same in every encoding,
 * and is given as a text. So is code that holds a character Windows-1252 does not have, which only comes from imported code.
 *
 * @param source - The code
 * @param accents - How the code writes accented letters
 * @returns What the file holds
 */
export function toScriptContent(source: string, accents: TAccentStyle): BlobPart {
  const [, bytes] = accents === EAccentStyle.RAW ? encodeCp1252(source) : [null, null];

  return bytes === null ? source : new Uint8Array(bytes);
}
