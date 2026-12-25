import { foldable, getIndentation, indentUnit } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";

import { readingField, setReading } from "./field-state.helper.ts";
import { readSheet } from "./reading.helper.ts";
import { FOLDS, INDENTS } from "./shape.helper.ts";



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
 * @returns The stretch that folds, or null for none
 */
function fold(number: number): string | null {
  const state = createState();
  const { from, to } = state.doc.line(number);
  const range = foldable(state, from, to);

  return range === null ? null : state.sliceDoc(range.from, range.to);
}

describe("the shape of the text", () => {
  it("should fold a block from the line it opens on, and none that is on one line or is never closed", () => {
    expect(fold(1)).toBe("\n  a { shadow: 1; }\n  b {\n    shadow: 1;\n  }\n");
    expect(fold(2)).toBeNull();
    expect(fold(3)).toBe("\n    shadow: 1;\n  ");
    expect(fold(4)).toBeNull();
    expect(fold(7)).toBeNull();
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
});
