import type { Extension } from "@codemirror/state";

import { EditorView } from "@codemirror/view";



/**
 * @description
 * Write the space that does not break, a U+00A0, as the one everybody means. A Mac types it for a space while Option is held,
 * which many keyboards need for a brace, and text that is copied from a page is full of it. Nobody can tell the two apart.
 *
 * @param text - What is typed or pasted
 * @returns The same with plain spaces
 */
function toPlainSpaces(text: string): string {
  return text.replaceAll("\u00A0", " ");
}

/**
 * @description
 * Have only plain spaces come into the text, whether they are typed, pasted or dropped.
 * A text that is to hold the other one has it written as an escape.
 */
export const plainSpaces: Extension = [
  EditorView.clipboardInputFilter.of(toPlainSpaces),
  EditorView.inputHandler.of((view, from, to, text) => {
    const insert = toPlainSpaces(text);
    const { main } = view.state.selection;

    if (insert === text) {
      return false;
    }

    view.dispatch(
      from === main.from && to === main.to ? view.state.replaceSelection(insert) : { changes: { from, to, insert }, selection: { anchor: from + insert.length } },
      { scrollIntoView: true, userEvent: "input.type" },
    );

    return true;
  }),
];
