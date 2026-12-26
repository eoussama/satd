import type { Extension } from "@codemirror/state";

import { EditorState } from "@codemirror/state";



/**
 * @description
 * The text of a document nothing was made in yet: its name, and nothing else
 */
const ONLY_NAMED = /^\s*@name\s+"(?:\\.|[^"\\\n])*"\s*(?:;\s*)?$/;

/**
 * @description
 * A text that names the document it is of
 */
const NAMED = /^[ \t]*@name\s/m;

/**
 * @description
 * How long a text that is a name alone can be, in characters. A longer one is not looked at.
 */
const NAME_ROOM = 1000;

/**
 * @description
 * Have a whole screen that is pasted into an empty document take the place of the line that names it, wherever the caret is.
 * The document would be named twice otherwise, which is told as a problem.
 */
export const pasteOverName: Extension = EditorState.transactionFilter.of((transaction) => {
  const { doc } = transaction.startState;

  if (!transaction.isUserEvent("input.paste") || doc.length > NAME_ROOM || !ONLY_NAMED.test(doc.toString())) {
    return transaction;
  }

  const pasted: Array<string> = [];

  transaction.changes.iterChanges((_from, _to, _start, _end, inserted) => pasted.push(inserted.toString()));

  const insert = pasted.join("");

  return NAMED.test(insert)
    ? { changes: { from: 0, to: doc.length, insert }, selection: { anchor: insert.length }, scrollIntoView: true, userEvent: "input.paste" }
    : transaction;
});
