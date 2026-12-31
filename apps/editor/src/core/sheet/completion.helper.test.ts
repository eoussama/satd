import type { CompletionResult } from "@codemirror/autocomplete";
import type { TNullable } from "@eoussama/core";

import { CompletionContext, pickedCompletion } from "@codemirror/autocomplete";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SHOP } from "../../test/palettes.ts";
import { createCompletionSource } from "./completion.helper.ts";
import { readingField, setReading } from "./field-state.helper.ts";
import { readSheet } from "./reading.helper.ts";



let view: TNullable<EditorView> = null;

/**
 * @description
 * List what a text can go on with, in a field
 *
 * @param text - The text, with a bar for the caret
 * @returns What the list shows, or null when it does not open
 */
function list(text: string): TNullable<CompletionResult> {
  const [caret, source] = [text.indexOf("|"), text.replace("|", "")];
  const ask = createCompletionSource(() => ({ models: [{ id: 411, name: "Infernus" }], sprites: ["ld_beat:chit"], palettes: [SHOP] }), () => null);

  view = new EditorView({ state: EditorState.create({ doc: source, selection: { anchor: caret }, extensions: [readingField] }) });
  view.dispatch({ effects: setReading.of(readSheet(source)) });

  return ask(new CompletionContext(view.state, caret, false));
}

describe("the list of what the text can go on with", () => {
  afterEach(() => {
    view?.destroy();
  });

  it("should offer what there is where the caret is, the likeliest first", () => {
    const found = list("a {\n  al|\n}\n");

    expect(found?.from).toBe(6);
    expect(found?.options.map(({ label }) => label)).toContain("alignment");
    expect(found?.options.map(({ boost = 0 }) => boost)).toEqual(found?.options.map((_, index) => Math.max(-99, 99 - index)));
    expect(list("a {\n  // al|\n}\n")).toBeNull();
  });

  it("should write a property with its colon, put the caret before the end of it, and say what was picked for its values to be listed", () => {
    const found = list("a {\n  al|\n}\n");
    const option = found?.options.find(({ label }) => label === "alignment");
    const dispatch = vi.spyOn(view!, "dispatch");

    expect(option?.info).toBeDefined();

    if (typeof option?.apply === "function") {
      option.apply(view!, option, 6, 8);
    }

    expect(view?.state.doc.toString()).toBe("a {\n  alignment: ;\n}\n");
    expect(view?.state.selection.main.head).toBe(17);
    expect(dispatch.mock.calls[0]?.[0]).toMatchObject({ userEvent: "input.complete", annotations: pickedCompletion.of(option!) });
  });

  it("should write a color of a palette the text does not have with the palette, and put the caret behind the name", () => {
    const found = list("@name \"Shop\";\n\na { color: $go|; }\n");
    const option = found?.options.find(({ label }) => label === "$gold");

    if (typeof option?.apply === "function") {
      option.apply(view!, option, found!.from, found!.from + 3);
    }

    expect(option?.detail).toBe("Los Santos");
    expect(view?.state.doc.toString()).toBe("@name \"Shop\";\n\n@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}\n\na { color: $gold; }\n");
    expect(view?.state.sliceDoc(0, view.state.selection.main.head)).toMatch(/color: \$gold$/);
  });

  it("should write the number of a model that is picked by its name", () => {
    const found = list("a { font: 5; preview-model: inf|; }");
    const option = found?.options.find(({ label }) => label === "Infernus");

    if (typeof option?.apply === "function") {
      option.apply(view!, option, found!.from, found!.from + 3);
    }

    expect(view?.state.doc.toString()).toBe("a { font: 5; preview-model: 411; }");
  });
});
