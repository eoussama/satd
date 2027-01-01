import type { ITyped } from "../core/types/typing.type.ts";

import { toDrawn } from "../core/typing/drawn.helper.ts";



/**
 * @description
 * Make what is typed on the canvas out of what its field holds, where a new line is one
 *
 * @param value - What the field holds
 * @param start - Where what is selected starts in the text of the document, or where the caret is. It is the end of the text unless given.
 * @param end - Where what is selected ends, which is where it starts unless given
 * @param change - What else differs
 * @returns What is typed
 */
export function typed(value: string, start: number = value.replaceAll("\n", "~n~").length, end: number = start, change: Partial<ITyped> = {}): ITyped {
  return { ...toDrawn(value, change.isBackward === true ? start : end), id: "a", start, end, isBackward: false, composed: null, isColored: false, isLit: true, isActive: true, ...change };
}
