import type { Extension } from "@codemirror/state";
import type { TNullable } from "@eoussama/core";

import type { ISheetReading } from "../types/sheet.type.ts";

import { EditorView } from "@codemirror/view";
import { ESheetProblemCode } from "@satd/dsl";



/**
 * @description
 * Leave an opening brace alone where the text has the one that closes it already, as after a brace is deleted and typed again.
 * The field gives any other the brace that closes it. Here that would end the block at once, and what stands in it would be lost.
 *
 * @param readLast - Tells what the text said when it was read last
 * @returns The extension
 */
export function createBraces(readLast: () => TNullable<ISheetReading>): Extension {
  return EditorView.inputHandler.of((view, from, to, text) => {
    const isTyped = text === "{" && from === to && view.state.selection.ranges.length === 1;

    if (!isTyped || readLast()?.faults.some(({ code, start }) => code === ESheetProblemCode.UNEXPECTED_CLOSE && start >= to) !== true) {
      return false;
    }

    view.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length }, userEvent: "input.type" });

    return true;
  });
}
