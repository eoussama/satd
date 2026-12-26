import type { EditorState, Extension } from "@codemirror/state";

import { EditorView } from "@codemirror/view";
import { commentsField } from "./field-state.helper.ts";



/**
 * @description
 * What a line holds up to a place that is in no text and in no comment
 */
const PLAIN = /^(?:[^"/]|"(?:\\.|[^"\\])*"|\/(?![/*])|\/\*.*?\*\/)*$/;

/**
 * @description
 * What a line holds up to a place in a text, after a backslash or not
 */
const IN_TEXT = /^(?:[^"/]|"(?:\\.|[^"\\])*"|\/(?![/*])|\/\*.*?\*\/)*"(?:\\.|[^"\\])*$/;

/**
 * @description
 * Check if the caret of a field stands in a text of the document, between its quotes
 *
 * @param state - The field
 * @returns True if it does, false otherwise
 */
export function isInText(state: EditorState): boolean {
  const { from } = state.selection.main;
  const line = state.doc.lineAt(from);

  return IN_TEXT.test(line.text.slice(0, from - line.from));
}

/**
 * @description
 * Go past the semicolon or the closing quote right after the caret when it is typed, and have no second one.
 * A property that is taken from the list comes with both, and the hands type them all the same.
 * In a text a semicolon is a character like any other, and in a comment so are the two.
 */
export const passEnds: Extension = EditorView.inputHandler.of((view, from, to, text) => {
  const { state } = view;
  const line = state.doc.lineAt(from);
  const before = line.text.slice(0, from - line.from);
  const isNext = from === to && state.selection.ranges.length === 1 && state.sliceDoc(to, to + 1) === text;
  const isEnd = isNext && ((text === ";" && PLAIN.test(before)) || (text === "\"" && IN_TEXT.test(before)));

  if (!isEnd || state.field(commentsField, false)?.some(({ start, end }) => start < from && end > from) === true) {
    return false;
  }

  view.dispatch({ selection: { anchor: from + 1 }, scrollIntoView: true, userEvent: "input.type" });

  return true;
});
