import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it } from "vitest";

import { createBraces } from "./brace.helper.ts";
import { readSheet } from "./reading.helper.ts";



let view: EditorView | null = null;

/**
 * @description
 * Type an opening brace in a text where a bar stands in it, or over what stands between two
 *
 * @param text - The text, with a bar for the caret or one on each side of what is selected
 * @returns The text after that, with a bar for the caret, or null when the brace is left to the field, which closes it
 */
function type(text: string): string | null {
  const [from, to] = [text.indexOf("|"), text.lastIndexOf("|")];
  const source = text.replaceAll("|", "");
  const end = from === to ? to : to - 1;

  view = new EditorView({ state: EditorState.create({ doc: source, selection: { anchor: from, head: end }, extensions: [createBraces(() => readSheet(source))] }) });

  const isTaken = view.state.facet(EditorView.inputHandler).some(handle => handle(view!, from, end, "{", () => view!.state.update({})));
  const { doc, selection } = view.state;

  return isTaken ? `${doc.sliceString(0, selection.main.head)}|${doc.sliceString(selection.main.head)}` : null;
}

describe("a brace that is typed", () => {
  afterEach(() => {
    view?.destroy();
  });

  it("should not be closed again where the one that closes it is there, as after it was deleted", () => {
    expect(type("a |\n  shadow: 1;\n}\n")).toBe("a {|\n  shadow: 1;\n}\n");
    expect(type("@group {\n  a |\n    shadow: 1;\n  }\n}\n")).toBe("@group {\n  a {|\n    shadow: 1;\n  }\n}\n");
  });

  it("should be left to be closed anywhere else", () => {
    expect(type("a |\n\nb { }\n")).toBeNull();
    expect(type("a { } }\nb |\n")).toBeNull();
    expect(type("|a|\n}\n")).toBeNull();
  });
});
