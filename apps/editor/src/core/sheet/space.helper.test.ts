import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it } from "vitest";

import { plainSpaces } from "./space.helper.ts";



let view: EditorView | null = null;

/**
 * @description
 * Have something typed in a text
 *
 * @param text - The text
 * @param from - Where what is typed starts
 * @param to - Where what it takes the place of ends
 * @param typed - What is typed
 * @returns Whether it was taken care of, the text after that and where the caret is
 */
function type(text: string, from: number, to: number, typed: string): [isTaken: boolean, text: string, caret: number] {
  view = new EditorView({ state: EditorState.create({ doc: text, selection: { anchor: 5 }, extensions: [plainSpaces] }) });

  const isTaken = view.state.facet(EditorView.inputHandler).some(handle => handle(view!, from, to, typed, () => view!.state.update({})));

  return [isTaken, view.state.doc.toString(), view.state.selection.main.head];
}

describe("the spaces that come into the text", () => {
  afterEach(() => {
    view?.destroy();
  });

  it("should be plain where a Mac types another one, with Option held for a brace", () => {
    expect(type("title{}", 5, 5, "\u00A0")).toEqual([true, "title {}", 6]);
  });

  it("should be plain in more than one character, and where the caret is not", () => {
    expect(type("title{}", 0, 5, "my\u00A0hud\u00A0")).toEqual([true, "my hud {}", 7]);
  });

  it("should leave everything else to be typed as it is", () => {
    expect(type("title{}", 5, 5, " ")).toEqual([false, "title{}", 5]);
    expect(type("title{}", 5, 5, "é")).toEqual([false, "title{}", 5]);
  });

  it("should be plain in what is pasted or dropped", () => {
    const state = EditorState.create({ extensions: [plainSpaces] });

    expect(state.facet(EditorView.clipboardInputFilter).reduce((text, filter) => filter(text, state), "title\u00A0{\n\u00A0\u00A0shadow: 1;\n}")).toBe("title {\n  shadow: 1;\n}");
  });
});
