import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it } from "vitest";

import { commentsField } from "./field-state.helper.ts";
import { passEnds } from "./pass.helper.ts";



let view: EditorView | null = null;

/**
 * @description
 * Type a character in a text where a bar stands in it
 *
 * @param text - The text, with a bar for the caret
 * @param character - What is typed
 * @returns The text after that, with a bar for the caret, or null when the character is typed like any other
 */
function type(text: string, character: string): string | null {
  const caret = text.indexOf("|");

  view = new EditorView({ state: EditorState.create({ doc: text.replace("|", ""), selection: { anchor: caret }, extensions: [commentsField, passEnds] }) });

  const isTaken = view.state.facet(EditorView.inputHandler).some(handle => handle(view!, caret, caret, character, () => view!.state.update({})));
  const { doc, selection } = view.state;

  return isTaken ? `${doc.sliceString(0, selection.main.head)}|${doc.sliceString(selection.main.head)}` : null;
}

describe("what ends a value", () => {
  afterEach(() => {
    view?.destroy();
  });

  it("should be gone past when it is typed where it stands already", () => {
    expect(type("shadow: 3|;", ";")).toBe("shadow: 3;|");
    expect(type("text: \"Bank|\";", "\"")).toBe("text: \"Bank\"|;");
    expect(type("text: \"a \\\"b\\\"|\";", "\"")).toBe("text: \"a \\\"b\\\"\"|;");
    expect(type("text: \"Bank\"|;", ";")).toBe("text: \"Bank\";|");
    expect(type("/* a \" */ shadow: 3|;", ";")).toBe("/* a \" */ shadow: 3;|");
  });

  it("should be typed anywhere else", () => {
    expect(type("shadow: 3|", ";")).toBeNull();
    expect(type("text: |\"Bank\";", "\"")).toBeNull();
    expect(type("text: \"a|;b\";", ";")).toBeNull();
    expect(type("text: \"a\\|\"", "\"")).toBeNull();
    expect(type("// a|;", ";")).toBeNull();
    expect(type("/* a\nb|; */", ";")).toBeNull();
    expect(type("shadow: 3|;", "4")).toBeNull();
  });
});
