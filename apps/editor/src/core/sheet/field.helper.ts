import type { Extension } from "@codemirror/state";

import type { ISheetFieldOptions } from "../types/sheet.type.ts";

import { acceptCompletion, completionKeymap } from "@codemirror/autocomplete";
import { indentLess, indentMore } from "@codemirror/commands";
import { codeFolding, foldGutter, foldKeymap, indentOnInput, indentUnit } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { createBraces } from "./brace.helper.ts";
import { createColors } from "./colors.helper.ts";
import { closeComments } from "./comment.helper.ts";
import { createCompletion } from "./completion.helper.ts";
import { FAULT_NUMBERS } from "./faults.helper.ts";
import { commentsField, faultsField, pickedField, readingField } from "./field-state.helper.ts";
import { passEnds } from "./pass.helper.ts";
import { SAMPLE } from "./sample.helper.ts";
import { FOLDS, INDENTS } from "./shape.helper.ts";
import { plainSpaces } from "./space.helper.ts";
import { TIPS } from "./tips.helper.ts";



/*
 * What the editor of code knows of the text of a document: its colors, what is wrong with it, which of it is selected on the canvas,
 * what folds, how a line is indented, what a word means, and what it can go on with.
 * All of it goes by what the text says (reading.helper.ts), which is handed to the field each time it is read.
 */

/**
 * @description
 * What the marks of the text of a document look like.
 * A swatch stands in the middle of the letters beside it, and not on their line: browsers do not agree on where
 * a button with nothing in it stands on a line, and Safari lets it hang below.
 */
const LOOK = EditorView.theme({
  ".cm-fault": { textDecoration: "underline wavy var(--destructive) 1px", textDecorationSkipInk: "none", textUnderlineOffset: "3px" },
  ".cm-fault-warning": { textDecorationColor: "var(--warning)" },
  ".cm-lineNumbers .cm-fault-line": { color: "var(--destructive)" },
  ".cm-lineNumbers .cm-fault-line-warning": { color: "var(--warning)" },
  ".cm-picked": { backgroundColor: "color-mix(in srgb, var(--primary) 14%, transparent)", boxShadow: "inset 2px 0 0 var(--primary)" },
  ".cm-swatch": { position: "relative", display: "inline-block", width: "10px", height: "10px", marginRight: "4px", padding: "0", verticalAlign: "middle", overflow: "hidden", border: "1px solid color-mix(in srgb, var(--foreground) 45%, transparent)", borderRadius: "2px" },
  ".cm-swatch:hover": { borderColor: "var(--foreground)" },
  ".cm-swatch > span": { position: "absolute", inset: "0" },
  ".cm-tip": { maxWidth: "320px", padding: "6px 10px", fontSize: "12px", lineHeight: "16px", textWrap: "pretty" },
  ".cm-tip + .cm-tip": { borderTop: "1px solid var(--border)" },
  ".cm-tip-title": { marginBottom: "2px", fontFamily: "var(--font-mono)", fontWeight: "600" },
  ".cm-foldGutter .cm-gutterElement": { width: "14px", padding: "0", cursor: "pointer", textAlign: "center" },
  ".cm-fold-mark": { display: "block", width: "5px", height: "5px", margin: "5px auto 0", borderRight: "1px solid", borderBottom: "1px solid", transform: "rotate(45deg)", opacity: "0", transition: "opacity 100ms" },
  ".cm-fold-mark-closed": { margin: "6px 6px 0 3px", transform: "rotate(-45deg)" },
  ".cm-gutters:hover .cm-fold-mark, .cm-fold-mark-closed": { opacity: "1" },
  ".cm-foldGutter .cm-gutterElement:hover": { color: "var(--foreground)" },
  ".cm-sample": { marginTop: "18px", padding: "0 16px 0 6px", color: "color-mix(in srgb, var(--muted-foreground) 60%, transparent)", whiteSpace: "pre", pointerEvents: "none", userSelect: "none" },
  ".cm-foldPlaceholder": { margin: "0 2px", padding: "0 6px", backgroundColor: "var(--accent)", color: "var(--muted-foreground)", border: "none", borderRadius: "3px" },
});

/**
 * @description
 * Make the mark a block is folded and unfolded with, before its first line
 *
 * @param isOpen - Whether the block shows
 * @returns The mark
 */
function createFoldMark(isOpen: boolean): HTMLElement {
  const mark = document.createElement("span");

  mark.className = isOpen ? "cm-fold-mark" : "cm-fold-mark cm-fold-mark-closed";
  mark.title = isOpen ? "Fold" : "Unfold";

  return mark;
}

/**
 * @description
 * Make what a field knows of the text of a document
 *
 * @param options - What it is asked for
 * @returns What to make the field with
 */
export function createSheetField(options: ISheetFieldOptions): Extension {
  const { onPick, readKnowledge, readLast, unit } = options;

  return [
    LOOK,
    EditorView.lineWrapping,
    readingField,
    pickedField,
    commentsField,
    faultsField,
    createColors(onPick),
    FAULT_NUMBERS,
    codeFolding({ placeholderText: "…" }),
    foldGutter({ markerDOM: createFoldMark }),
    FOLDS,
    INDENTS,
    indentUnit.of(unit),
    EditorState.tabSize.of(unit === "\t" ? 4 : unit.length),
    indentOnInput(),
    TIPS,
    SAMPLE,
    closeComments,
    createBraces(readLast),
    passEnds,
    plainSpaces,
    createCompletion(readKnowledge, readLast),
    EditorState.languageData.of(() => [{
      closeBrackets: { brackets: ["(", "{", "\""] },
      commentTokens: { line: "//", block: { open: "/*", close: "*/" } },
      indentOnInput: /^\s*\}$/,
    }]),
    keymap.of([
      ...completionKeymap,
      ...foldKeymap,
      { key: "Tab", run: acceptCompletion },
      { key: "Tab", run: indentMore, shift: indentLess },
    ]),
  ];
}
