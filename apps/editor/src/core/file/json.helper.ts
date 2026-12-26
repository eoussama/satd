import type { TResult } from "@eoussama/core";

import { tryCatchSync } from "@eoussama/core";
import { toPlainSheet } from "../character/code.helper.ts";



/**
 * @description
 * What the JSON of the editor starts with, whatever a page or a chat put before it that does not show
 */
const STARTS_AS_JSON = /^[^\w"]{0,8}\{/;

/**
 * @description
 * Read JSON that a person may have carried from somewhere. A page or a chat it went through changes its spaces and its quotes,
 * which makes no JSON of it: it is read as what was meant then.
 *
 * @param text - The text, which is not trusted
 * @returns What it holds, or an error when it is no JSON either way
 */
export function parseJson(text: string): TResult<Error, unknown> {
  const [error, value] = tryCatchSync<Error, unknown>(() => JSON.parse(text));

  if (error === null || !STARTS_AS_JSON.test(text)) {
    return error === null ? [null, value] : [error, null];
  }

  return tryCatchSync<Error, unknown>(() => JSON.parse(toPlainSheet(text)));
}
