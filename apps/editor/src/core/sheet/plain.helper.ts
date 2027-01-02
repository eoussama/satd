import type { EditorState, Extension } from "@codemirror/state";

import { unfoldSheet } from "@satd/link";
import { toMeantSheet, toMinus, toPlainName, toPlainSheet, toPlainText } from "@satd/plain";
import { createPlainInput } from "../code/plain.helper.ts";
import { commentsField } from "./field-state.helper.ts";
import { isInText } from "./pass.helper.ts";



/*
 * What is meant by what comes into the text of a document depends on where the caret is: in a text it is what a player reads,
 * in a comment it is whatever its writer wants it to be, and anywhere else it is the language of the text.
 */

/**
 * @description
 * What a line holds up to a place in a comment that begins on it, with what opens the comment
 */
const IN_COMMENT = /^(?:[^"/]|"(?:\\.|[^"\\])*"|\/(?![/*])|\/\*.*?\*\/)*(\/\/|\/\*(?!.*\*\/))/;

/**
 * @description
 * Find what opens the comment the caret of a field is in
 *
 * @param state - The field
 * @returns The two characters that open it, or nothing when the caret is in no comment
 */
function findOpening(state: EditorState): string {
  const { from } = state.selection.main;
  const isLong = state.field(commentsField, false)?.some(({ start, end }) => start < from && end > from) === true;

  return isLong ? "/*" : IN_COMMENT.exec(state.sliceDoc(state.doc.lineAt(from).from, from))?.[1] ?? "";
}

/**
 * @description
 * Tell what is meant by what is typed in the text of a document. The quotes and the dashes of a comment are its own,
 * and only its spaces are made plain. A dash that is in no text is a minus.
 *
 * @param text - What is typed, with the letter before it where it is an accent
 * @param state - The field, as it was before
 * @returns What is meant
 */
export function toTypedSheet(text: string, state: EditorState): string {
  const plain = toPlainText(text);

  if (plain === text) {
    return text;
  }

  if (findOpening(state) !== "") {
    return toPlainName(text);
  }

  return isInText(state) ? plain : toPlainText(toMinus(text));
}

/**
 * @description
 * Tell what is meant by what is pasted or dropped in the text of a document. What goes into a comment is a comment as far as its line goes,
 * or up to where it is closed. Of the answer of a chat that was copied whole, only the code is meant, and what it only says the kind of,
 * as a panel in four lines, is written out.
 *
 * @param text - The text, as it was pasted
 * @param state - The field, as it was before
 * @returns What is meant
 */
export function toPastedSheet(text: string, state: EditorState): string {
  const opening = findOpening(state);

  if (opening !== "") {
    return toPlainSheet(`${opening}${text}`).slice(opening.length);
  }

  if (isInText(state)) {
    return toPlainSheet(text, true);
  }

  // A panel in four lines can have a color the text names, stand in a group that is somewhere, or be called what something is called already.
  const { from, to } = state.selection.main;
  const [before, meant, after] = [state.sliceDoc(0, from), toMeantSheet(text), state.sliceDoc(to)];

  return unfoldSheet(`${before}${meant}${after}`, { start: from, end: from + meant.length }).slice(from, after === "" ? undefined : -after.length);
}

/**
 * @description
 * What the text of a document does with the characters that come into it that look like others or do not show
 */
export const SHEET_INPUT: Extension = createPlainInput({ toTyped: toTypedSheet, toPasted: toPastedSheet });
