import type { Extension } from "@codemirror/state";

import { closeBrackets } from "@codemirror/autocomplete";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { toPlainSheet, toPlainText } from "@satd/plain";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isInText, passEnds } from "../sheet/pass.helper.ts";
import { createPlainInput } from "./plain.helper.ts";



let view: EditorView;

/**
 * @description
 * Make a field with code in it
 *
 * @param code - The code, with a bar where the caret is, or one at each end of what is selected
 * @param extensions - What else the field knows
 */
function open(code: string, extensions: Extension = []): void {
  const [before = "", selected = "", after] = code.split("|");
  const [head, tail] = after === undefined ? ["", selected] : [selected, after];

  view = new EditorView({
    parent: document.body,
    state: EditorState.create({
      doc: `${before}${head}${tail}`,
      selection: { anchor: before.length, head: before.length + head.length },
      extensions: [
        extensions,
        closeBrackets(),
        EditorState.languageData.of(() => [{ closeBrackets: { brackets: ["(", "{", "\""] } }]),
        createPlainInput({ toTyped: toPlainText, toPasted: (text, state) => toPlainSheet(text, isInText(state)) }),
      ],
    }),
  });
}

/**
 * @description
 * Type something in the field, the way the field takes what the browser typed in the page
 *
 * @param text - What is typed
 * @param from - Where it goes, in place of what is selected unless given
 * @param to - Where what it takes the place of ends
 */
function type(text: string, from: number = view.state.selection.main.from, to: number = view.state.selection.main.to): void {
  const insert = (): ReturnType<EditorState["update"]> => view.state.update({ changes: { from, to, insert: text }, selection: { anchor: from + text.length }, userEvent: "input.type" });

  if (!view.state.facet(EditorView.inputHandler).some(handle => handle(view, from, to, text, insert))) {
    view.dispatch(insert());
  }
}

/**
 * @description
 * Read what the field holds
 *
 * @returns The code, with a bar where the caret is
 */
function read(): string {
  const { doc, selection } = view.state;

  return `${doc.sliceString(0, selection.main.head)}|${doc.sliceString(selection.main.head)}`;
}

/**
 * @description
 * Tell what is pasted when something is on the clipboard
 *
 * @param text - What is on the clipboard
 * @returns What goes into the field
 */
function paste(text: string): string {
  return view.state.facet(EditorView.clipboardInputFilter).reduce((pasted, filter) => filter(pasted, view.state), text);
}

describe("what comes into a field of code", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    view.destroy();
    vi.useRealTimers();
  });

  describe("typed", () => {
    it("should be a space where a Mac types another one, with Option held for a brace", () => {
      open("title|");
      type("\u00A0");

      expect(read()).toBe("title |");

      type("{");

      expect(read()).toBe("title {|}");
    });

    it("should be plain in place of what is selected, and where the caret is not", () => {
      open("a|b|c");
      type("\u202F");

      expect(read()).toBe("a |c");

      type("x\u00A0y", 0, 1);

      expect(read()).toBe("x y| c");
    });

    it("should do what the plain key does: a quote and a brace close, and a quote that is there is passed", () => {
      open("text: |", passEnds);
      type("\u201C");

      expect(read()).toBe("text: \"|\"");

      type("\u201D");

      expect(read()).toBe("text: \"\"|");

      type("\uFF5B");

      expect(read()).toBe("text: \"\"{|}");
    });

    it("should stay as it is where a system puts a curly quote in place of a straight one", () => {
      open("text: \"|\"");
      type("\u201C", 6, 7);

      expect(read()).toBe("text: \"|\"");
    });

    it("should be two hyphens where a system makes a dash of them", () => {
      open("a -|");
      type("\u2014", 2, 3);

      expect(read()).toBe("a --|");
    });

    it("should be one letter where the accent comes by itself", () => {
      open("text: \"e|\"");
      type("\u0301");

      expect(read()).toBe("text: \"\u00E9|\"");
    });

    it("should keep the tabs of lines that come in at once", () => {
      open("|");
      type("a {\n\ttext:\u00A0\"b\";\n}");

      expect(read()).toBe("a {\n\ttext: \"b\";\n}|");
    });

    it("should be nothing for what does not show, and itself for everything else", () => {
      open("a|");
      type("\u200B");

      expect(read()).toBe("a|");

      for (const letter of "\u00E9\u0142\u041F\u20AC@#~\\") {
        type(letter);
      }

      expect(read()).toBe("a\u00E9\u0142\u041F\u20AC@#~\\|");
    });
  });

  describe("pasted or dropped", () => {
    it("should be the code that is meant", () => {
      open("|");

      expect(paste("title\u00A0{\n\u00A0\u00A0text: \u201CIt\u2019s\u201D;\n}")).toBe("title {\n  text: \"It's\";\n}");
    });

    it("should be what is meant where it is dropped, and not where the caret is", () => {
      const places: Array<number> = [];

      open("a { } // |", createPlainInput({ toTyped: text => text, toPasted: (_, { selection }) => {
        places.push(selection.main.from);

        // Nothing of it goes into the field, which has no pointer here.
        return "";
      } }));
      vi.spyOn(view, "posAtCoords").mockReturnValue(2);

      const drop = (text: string): boolean => view.contentDOM.dispatchEvent(Object.assign(new MouseEvent("drop", { bubbles: true, cancelable: true }), { dataTransfer: { getData: () => text, files: [] } }));

      drop("b");
      paste("c");
      drop("");
      paste("d");

      expect(places).toEqual([2, 9, 9]);
    });

    it("should not end the text it is pasted in", () => {
      open("a { text: \"|\"; }");

      expect(paste("say \u201Chi\u201D")).toBe("say \\\"hi\\\"");
    });
  });

  describe("composed", () => {
    it("should be left to the input method until it is done, and be plain then", () => {
      open("position|");
      view.contentDOM.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      view.dispatch({ changes: { from: 8, insert: "\uFF1A\u3000\uFF11" }, selection: { anchor: 11 }, userEvent: "input.type.compose" });

      expect(read()).toBe("position\uFF1A\u3000\uFF11|");

      view.contentDOM.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      vi.runAllTimers();

      expect(read()).toBe("position: 1|");
    });

    it("should stay as it is where it is a letter with an accent", () => {
      open("caf|");
      view.contentDOM.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      view.dispatch({ changes: { from: 3, insert: "\u00E9" }, selection: { anchor: 4 }, userEvent: "input.type.compose" });
      view.contentDOM.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      vi.runAllTimers();

      expect(read()).toBe("caf\u00E9|");
    });
  });
});
