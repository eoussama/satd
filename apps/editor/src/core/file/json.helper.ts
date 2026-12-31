import type { TResult } from "@eoussama/core";

import { tryCatchSync } from "@eoussama/core";
import { toPlainSheet } from "../character/code.helper.ts";
import { SHEET_MAX_LENGTH } from "../consts/sheet.const.ts";



/**
 * @description
 * What the JSON of the editor starts with, whatever a page or a chat put before it that does not show
 */
const STARTS_AS_JSON = /^[^\w"]{0,8}\{/;

/**
 * @description
 * Read JSON that a person may have carried from somewhere. A page or a chat it went through changes its spaces and its quotes,
 * which makes no JSON of it: it is read as what was meant then. What is longer than anyone carries like that is only read as it is,
 * since looking through all of it keeps everything else waiting.
 *
 * @param text - The text, which is not trusted
 * @returns What it holds, or an error when it is no JSON either way
 */
export function parseJson(text: string): TResult<Error, unknown> {
  const [error, value] = tryCatchSync<Error, unknown>(() => JSON.parse(text));

  if (error === null || text.length > SHEET_MAX_LENGTH || !STARTS_AS_JSON.test(text)) {
    return error === null ? [null, value] : [error, null];
  }

  return tryCatchSync<Error, unknown>(() => JSON.parse(toPlainSheet(text)));
}
