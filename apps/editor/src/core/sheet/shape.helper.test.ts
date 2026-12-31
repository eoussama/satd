import { codeFolding, foldable, foldedRanges, getIndentation, indentUnit } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, runScopeHandlers } from "@codemirror/view";
import { describe, expect, it, vi } from "vitest";

import { readingField, setReading } from "./field-state.helper.ts";
import { readSheet } from "./reading.helper.ts";
import { FOLD_KEYS, FOLDS, INDENTS } from "./shape.helper.ts";



const SOURCE = "@group panel {\n  a { shadow: 1; }\n  b {\n    shadow: 1;\n  }\n}\nopen {\n  shadow: 1;\n";

/**
 * @description
 * Make the state of a field that knows a text
 *
 * @param source - The text
 * @returns The state
 */
function createState(source: string = SOURCE): EditorState {
  const state = EditorState.create({ doc: source, extensions: [readingField, FOLDS, INDENTS, indentUnit.of("  ")] });

  return state.update({ effects: setReading.of(readSheet(source)) }).state;
}

/**
 * @description
 * Tell what folds at a line
 *
 * @param number - The line, counted from 1
 * @param source - The text, the one of the tests unless given
 * @returns The stretch that folds, or null for none
 */
function fold(number: number, source: string = SOURCE): string | null {
  const state = createState(source);
  const { from, to } = state.doc.line(number);
  const range = foldable(state, from, to);

  return range === null ? null : state.sliceDoc(range.from, range.to);
}

/**
 * @description
 * Press a key with Control and Alt in a field that knows the text, and tell what comes of it
 *
 * @param key - What the key types
 * @param code - The place of the key
 * @returns Whether the field took the key, and how many blocks are folded after it
 */
function press(key: string, code: string): [isTaken: boolean, folded: number] {
  const view = new EditorView({ doc: SOURCE, extensions: [readingField, FOLDS, codeFolding(), keymap.of(FOLD_KEYS)] });
  const event = new KeyboardEvent("keydown", { key, code, ctrlKey: true, altKey: true });

  view.dispatch({ effects: setReading.of(readSheet(SOURCE)) });
  // The document of the tests takes Alt for AltGr.
  vi.spyOn(event, "getModifierState").mockReturnValue(false);

  const isTaken = runScopeHandlers(view, event, "editor");
  const { size } = foldedRanges(view.state);

  view.destroy();

  return [isTaken, size];
}

describe("the shape of the text", () => {
  it("should fold a block from the line it opens on, and none that is on one line or is never closed", () => {
    expect(fold(1)).toBe("\n  a { shadow: 1; }\n  b {\n    shadow: 1;\n  }\n");
    expect(fold(2)).toBeNull();
    expect(fold(3)).toBe("\n    shadow: 1;\n  ");
    expect(fold(4)).toBeNull();
    expect(fold(7)).toBeNull();
  });

  it("should fold a palette as any other block", () => {
    expect(fold(1, "@palette Shop {\n  $gold: red;\n}\n\na { color: $gold; }\n")).toBe("\n  $gold: red;\n");
    expect(fold(1, "@palette Shop { $gold: red; }\n")).toBeNull();
  });

  it("should fold nothing while the text was not read since it was typed", () => {
    const state = createState().update({ changes: { from: 0, insert: " " } }).state;

    expect(foldable(state, 0, state.doc.line(1).to)).toBeNull();
  });

  it("should indent a line as the one before it, a step more after a brace and a step less at one", () => {
    const indent = (source: string): number | null => getIndentation(createState(source), source.length);

    expect(indent("")).toBe(0);
    expect(indent("a {\n")).toBe(2);
    expect(indent("a {   // note\n")).toBe(2);
    expect(indent("a {\n    shadow: 1;\n\n")).toBe(4);
    expect(indent("a {\n  shadow: 1;\n}")).toBe(0);
    expect(indent("a { shadow: 1; }\n")).toBe(0);
  });

  it("should fold all of it with Control, Alt and a bracket, and nothing for a bracket that AltGr types", () => {
    expect(press("[", "BracketLeft")).toEqual([true, 1]);
    // The brackets of a German keyboard, as a browser on Windows can tell of them.
    expect(press("[", "Digit8")).toEqual([false, 0]);
    expect(press("]", "Digit9")).toEqual([false, 0]);
    // What AltGr types where a US keyboard has the bracket.
    expect(press("~", "BracketLeft")).toEqual([false, 0]);
  });
});
