import type { ISheetColorSpot } from "../types/sheet.type.ts";

import { EditorState } from "@codemirror/state";
import { EditorView, runScopeHandlers } from "@codemirror/view";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createColors } from "./colors.helper.ts";
import { commentsField, pickedField, readingField, setPicked, setReading } from "./field-state.helper.ts";
import { readSheet } from "./reading.helper.ts";



const SOURCE = "$gold: gold; /* a\n#FFF */\na { color: $gold; box-color: #112233; text: \"#FFF\"; }\nb {\n  shadow: 1;\n}\n";

let view: EditorView;

/**
 * @description
 * Show the text in a field with its colors
 *
 * @param onPick - What is told of the color whose square is clicked
 * @param source - The text
 */
function show(onPick: (spot: ISheetColorSpot) => void = () => {}, source: string = SOURCE): void {
  view = new EditorView({ state: EditorState.create({ doc: source, extensions: [readingField, pickedField, commentsField, createColors((_, spot) => onPick(spot))] }) });
  view.dispatch({ effects: setReading.of(readSheet(source)) });
}

/**
 * @description
 * Read the pieces of the text that have a color
 *
 * @param name - The class that gives the color
 * @returns What each holds
 */
function pieces(name: string): Array<string | null> {
  return Array.from(view.dom.querySelectorAll(`.${name}`), piece => piece.textContent);
}

describe("the colors of the text", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    view.destroy();
  });

  it("should tell comments, names, properties and values apart, a comment over two lines too", () => {
    show();

    expect(pieces("text-code-comment")).toEqual(["/* a", "#FFF */"]);
    expect(pieces("text-code-keyword")).toEqual(["$gold", "$gold"]);
    expect(pieces("text-code-string")).toEqual(["\"#FFF\""]);
    expect(pieces("text-code-tag")).toEqual(["a", "b"]);
    expect(pieces("whitespace-nowrap")).not.toContain("\"#FFF\"");
  });

  it("should break what is as long as a line, as the name of a palette, which would make every line as wide otherwise", () => {
    show(undefined, "@palette \"The police of Los Santos\" {\n  $gold: #F2C14E;\n}\na { color: $The_police_of_Los_Santos.gold; }\n");

    expect(pieces("text-code-tag")).toEqual(["\"The police of Los Santos\"", "a"]);
    expect(pieces("text-code-keyword")).toContain("$The_police_of_Los_Santos.gold");
    expect(pieces("whitespace-nowrap")).toEqual(["@palette", "$gold", "#F2C14E", "a", "color"]);
  });

  it("should pick a color of the line the caret is on with a key, the last one before it or else the first, and leave the key alone on a line without one", () => {
    const onPick = vi.fn();

    show(onPick);

    /**
     * @description
     * Press the key with the caret at a place
     *
     * @param place - The place in the text
     * @returns True if the field took the key
     */
    const press = (place: number): boolean => {
      view.dispatch({ selection: { anchor: place } });

      return runScopeHandlers(view, new KeyboardEvent("keydown", { key: "Enter", altKey: true }), "editor");
    };

    expect(press(SOURCE.indexOf(" }\nb"))).toBe(true);
    expect(press(0)).toBe(true);
    expect(press(SOURCE.indexOf("shadow"))).toBe(false);
    expect(onPick.mock.calls.map(([spot]) => (spot as ISheetColorSpot).start)).toEqual([SOURCE.indexOf("#112233"), SOURCE.indexOf("gold;")]);
  });

  it("should put a square before each color that is written, and tell which one is clicked, where it is by then", () => {
    const onPick = vi.fn();

    show(onPick);

    const swatches = view.dom.querySelectorAll<HTMLElement>(".cm-swatch");

    expect(swatches).toHaveLength(2);

    view.dispatch({ changes: { from: 0, insert: "// one more\n" } });
    view.dom.querySelectorAll<HTMLElement>(".cm-swatch")[1]?.click();

    const start = SOURCE.indexOf("#112233") + 12;

    expect(onPick).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ color: 0x112233FF, start, end: start + 7 }));
  });

  it("should tell of the key that picks a color by the name it has on the keyboard", () => {
    const tip = (): string | undefined => view.dom.querySelector<HTMLElement>(".cm-swatch")?.title;

    show();
    expect(tip()).toBe("Pick this color, or press Alt+Enter on its line");

    view.destroy();
    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    show();
    expect(tip()).toBe("Pick this color, or press Option+Enter on its line");
  });

  it("should mark every line of the rules that are picked, until others are", () => {
    show();
    view.dispatch({ effects: setPicked.of(new Set(["b"])) });

    expect(pieces("cm-picked")).toEqual(["b {", "  shadow: 1;", "}"]);

    // The marks stand while the text is typed on, and the reading of it is a moment behind.
    view.dispatch({ changes: { from: SOURCE.indexOf("1;"), insert: "1" } });

    expect(pieces("cm-picked")).toEqual(["b {", "  shadow: 11;", "}"]);

    view.dispatch({ effects: setPicked.of(new Set()) });

    expect(pieces("cm-picked")).toEqual([]);
  });
});
