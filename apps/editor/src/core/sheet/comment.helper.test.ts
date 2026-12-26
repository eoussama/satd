import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it } from "vitest";

import { closeComments } from "./comment.helper.ts";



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

  view = new EditorView({ state: EditorState.create({ doc: text.replace("|", ""), selection: { anchor: caret }, extensions: [closeComments] }) });

  const isTaken = view.state.facet(EditorView.inputHandler).some(handle => handle(view!, caret, caret, character, () => view!.state.update({})));
  const { doc, selection } = view.state;

  return isTaken ? `${doc.sliceString(0, selection.main.head)}|${doc.sliceString(selection.main.head)}` : null;
}

describe("a comment that is typed", () => {
  afterEach(() => {
    view?.destroy();
  });

  it("should be closed as it is opened, so that nothing under it is part of it", () => {
    expect(type("/|\na { }", "*")).toBe("/* | */\na { }");
    expect(type("a { shadow: 1; /| }", "*")).toBe("a { shadow: 1; /* | */ }");
    expect(type("text: \"a\\\"/\"; /|", "*")).toBe("text: \"a\\\"/\"; /* | */");
  });

  it("should be ended by typing its end, and not have two", () => {
    expect(type("/* note *| */", "/")).toBe("/* note */|");
    expect(type("/* note *|*/ a", "/")).toBe("/* note */| a");
    expect(type("/* note *|", "/")).toBeNull();
  });

  it("should be typed as it is at more than one caret", () => {
    view = new EditorView({ state: EditorState.create({ doc: "/\n/", selection: EditorSelection.create([EditorSelection.cursor(1), EditorSelection.cursor(3)]), extensions: [closeComments, EditorState.allowMultipleSelections.of(true)] }) });

    expect(view.state.facet(EditorView.inputHandler).some(handle => handle(view!, 1, 1, "*", () => view!.state.update({})))).toBe(false);
  });

  it("should not be opened in a text or in a comment that ends with its line", () => {
    expect(type("text: \"/|\"", "*")).toBeNull();
    expect(type("// a /|", "*")).toBeNull();
    expect(type("(1 |", "*")).toBeNull();
    expect(type("/|", "a")).toBeNull();
  });
});
