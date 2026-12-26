import type { Extension } from "@codemirror/state";

import { EditorView } from "@codemirror/view";



/**
 * @description
 * Close a comment as it is opened, so that what is under it is no part of it while it is typed: a slash and an asterisk
 * are given the ones that end the comment, and typing those goes past them.
 * A comment that is opened over some lines with nothing to end it would run to the end of the next one there is,
 * and take every TextDraw in between off the canvas. With more than one caret the two are typed at each, as any others.
 */
export const closeComments: Extension = EditorView.inputHandler.of((view, from, to, text) => {
  const { state } = view;

  if (state.selection.ranges.length > 1) {
    return false;
  }

  const before = state.sliceDoc(state.doc.lineAt(from).from, from);
  const [ending = ""] = /^[ \t]*\*\//.exec(state.sliceDoc(to, state.doc.lineAt(to).to)) ?? [];

  if (text === "/" && before.endsWith("*") && !before.endsWith("/*") && ending !== "") {
    view.dispatch({ changes: { from, to: to + ending.length, insert: "/" }, selection: { anchor: from + 1 }, userEvent: "input.type" });

    return true;
  }

  // Inside a text, and in a comment that ends with its line, the two are characters like any other.
  const isPlain = /^(?:[^"/]|"(?:\\.|[^"\\])*"|\/(?![/*]))*\/$/.test(before);

  if (text !== "*" || from !== to || !isPlain) {
    return false;
  }

  view.dispatch({ changes: { from, insert: "*  */" }, selection: { anchor: from + 2 }, userEvent: "input.type" });

  return true;
});
