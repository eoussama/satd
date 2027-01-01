import type { TNullable } from "@eoussama/core";

import type { ITyped, ITypedCode, IWritten, IWrittenCode, TTextRange } from "../types/typing.type.ts";

import { findBeside } from "./move.helper.ts";



/**
 * @description
 * List the codes that stand one right after the other from a place of the text on
 *
 * @param codes - What stands in the text
 * @param from - The place
 * @param way - -1 for those before it, 1 for those after it
 * @returns The codes, in the order of the text. A new line is none of them: the next line says it.
 */
function listBeside(codes: ReadonlyArray<ITypedCode>, from: number, way: -1 | 1): Array<ITypedCode> {
  const found: Array<ITypedCode> = [];
  let code = findBeside(codes, from, way);

  while (code !== null && !code.isBreak) {
    found.push(code);
    code = findBeside(codes, way < 0 ? code.start : code.end, way);
  }

  return way < 0 ? found.reverse() : found;
}

/**
 * @description
 * Tell which codes are written out at the caret: all that stand right beside it, the one that is being typed as far as it goes, and the one that is selected by itself.
 * While more than that is selected none is.
 *
 * @param typed - What is typed
 * @returns The codes, or null when none is at the caret
 */
export function readWritten(typed: ITyped): TNullable<IWritten> {
  const { codes, composed, end, open, start, text } = typed;
  const selected = start === end ? null : codes.find(code => !code.isBreak && code.start === start && code.end === end) ?? null;

  if (start !== end && selected === null) {
    return null;
  }

  // What an input method is not done with yet is not wrong yet.
  const write = ({ end: last, isStray, kind, start: first }: ITypedCode): IWrittenCode => ({
    text: text.slice(first, last),
    isWrong: (isStray || kind === null) && !(composed !== null && first >= composed[0] && last <= composed[1]),
  });

  const typing: TNullable<TTextRange> = open !== null && open[1] === start ? open : null;
  const before = [...listBeside(codes, typing?.[0] ?? start, -1).map(write), ...typing === null ? [] : [{ text: text.slice(...typing), isWrong: false }]];
  const after = listBeside(codes, end, 1).map(write);

  return before.length === 0 && after.length === 0 && selected === null ? null : { before, selected: selected === null ? null : write(selected), after };
}
