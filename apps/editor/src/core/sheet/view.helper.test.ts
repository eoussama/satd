import type { ISheetPickedColor, ISheetProblemLine, ISheetView } from "../types/sheet.type.ts";

import { foldable, foldCode, foldedRanges } from "@codemirror/language";
import { EditorSelection } from "@codemirror/state";
import { EditorView, runScopeHandlers } from "@codemirror/view";
import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { leaveFor } from "../../test/tabs.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { createProject } from "../project/project.helper.ts";
import { showProject } from "../project/session.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { watchSheet } from "./sync.helper.ts";
import { attachSheet } from "./view.helper.ts";



const SOURCE = "$gold: #F2C14E;\n\n@group panel {\n  origin: 100 100;\n\n  back {\n    use-box: true;\n  }\n\n  title {\n    text: \"Bank\";\n    color: $gold;\n  }\n}\n";

let parent: HTMLElement;
let field: ISheetView;
let stop: () => void;
let problems: ReadonlyArray<ISheetProblemLine> = [];
let picked: ISheetPickedColor | null = null;

/**
 * @description
 * Get the editor of code the field is made with
 *
 * @returns The editor
 */
function view(): EditorView {
  return EditorView.findFromDOM(parent)!;
}

/**
 * @description
 * Read the text the field shows
 *
 * @returns The text
 */
function shown(): string {
  return view().state.doc.toString();
}

/**
 * @description
 * Type something in the field, in place of something it has
 *
 * @param find - What the caret is put behind, and what is replaced when something is
 * @param text - What is typed
 * @param length - How much of the end of what is found is replaced, nothing unless given
 */
function type(find: string, text: string, length: number = 0): void {
  const to = shown().indexOf(find) + find.length;

  view().dispatch({ changes: { from: to - length, to, insert: text }, selection: { anchor: to - length + text.length }, userEvent: "input.type" });
}

/**
 * @description
 * Press a key in the field
 *
 * @param key - The key
 */
function press(key: string): void {
  runScopeHandlers(view(), new KeyboardEvent("keydown", { key }), "editor");
}

/**
 * @description
 * Have all of the document be a copy of a prefab with nothing of its own
 */
function becomeCopy(): void {
  const copy = { prefab: "p", name: "Card", version: 1, place: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, without: [], isArranged: false };

  useDocumentStore.getState().change("Make a prefab", document => ({
    ...document,
    groups: [{ id: "card", name: "card", group: null, copy }],
    textdraws: document.textdraws.map(textdraw => ({ ...textdraw, group: "card", part: textdraw.id })),
  }));
  vi.runAllTimers();
}

/**
 * @description
 * Read the lines that are marked as those of what is selected
 *
 * @returns What each holds
 */
function marked(): Array<string | null> {
  return Array.from(parent.querySelectorAll(".cm-picked"), line => line.textContent);
}

describe("the field of the text of the document", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    useSheetStore.getState().open(SOURCE);
    useDocumentStore.getState().open(createDocument({
      name: "Bank",
      textdraws: [createTextDraw({ id: "back", name: "back", position: { x: 100, y: 100 }, useBox: true }), createTextDraw({ id: "title", name: "title", position: { x: 100, y: 100 }, text: "Bank", color: 0xF2C14EFF })],
    }));
    stop = watchSheet();
    parent = document.createElement("div");
    document.body.append(parent);
    field = attachSheet(parent, {
      onProblems: (found) => {
        problems = found;
      },
      onColor: (color) => {
        picked = color;
      },
    });
    vi.runAllTimers();
  });

  afterEach(() => {
    field.dispose();
    stop();
    parent.remove();
    vi.useRealTimers();
  });

  it("should show the text, under a name, in its colors, as a field whose typing is in the history of the document", () => {
    const content = parent.querySelector(".cm-content");

    expect(shown()).toBe(SOURCE);
    expect(content?.getAttribute("aria-label")).toBe("Text of the document");
    expect(content?.getAttribute("aria-description")).toContain("Alt and Enter pick the color of a line.");
    expect(content?.hasAttribute("data-settled")).toBe(true);
    expect(parent.querySelector(".text-code-keyword")?.textContent).toBe("$gold");
    expect(parent.querySelectorAll(".cm-swatch")).toHaveLength(1);
  });

  it("should have the document say what is typed, and select what it is typed in", () => {
    type("Bank", "s");

    expect(useDocumentStore.getState().history.present.state.textdraws[1]?.text).toBe("Banks");
    expect(useDocumentStore.getState().selection).toEqual(["title"]);
  });

  it("should leave the caret where it types a name over in a prefab, whose TextDraws keep their ids, which are written beside it", () => {
    useProjectStore.setState({ prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } });
    // The field has the focus, which the document of the tests does not tell an editor of code.
    Object.defineProperty(view(), "hasFocus", { value: true });
    type("title", "s");

    expect(shown()).toContain("id: \"title\";");
    expect(view().state.selection.main.head).toBe(shown().indexOf("titles") + "titles".length);

    type("titles", "x");

    expect(shown().match(/id: "title";/g)).toHaveLength(1);
    expect(useDocumentStore.getState().history.present.state.textdraws.map(({ id, name }) => [id, name])).toEqual([["back", "back"], ["title", "titlesx"]]);
  });

  it("should leave the caret where it types something of a copy of a prefab over, which is written over it as its own, all of it one step", () => {
    becomeCopy();

    const { past } = useDocumentStore.getState().history;

    Object.defineProperty(view(), "hasFocus", { value: true });
    type("text: \"Bank", "s");

    expect(shown()).toContain("own: \"text\";");
    expect(view().state.selection.main.head).toBe(shown().indexOf("Banks") + "Banks".length);

    type("Banks", "y");

    expect(useDocumentStore.getState().history.present.state.textdraws[1]).toMatchObject({ text: "Banksy", own: ["text"] });
    expect(useDocumentStore.getState().history.past).toHaveLength(past.length + 1);

    useDocumentStore.getState().undo();

    expect(shown()).toContain("text: \"Bank\";");
    expect(shown()).not.toContain("own:");
  });

  it("should leave the caret where somebody types as something else changes, as a prefab does that is edited in another window, and take it to what an undo changes", () => {
    Object.defineProperty(view(), "hasFocus", { value: true });
    type("text: \"Bank", "s");
    useDocumentStore.getState().change("Update Card", document => ({ ...document, textdraws: document.textdraws.map((textdraw, index) => index === 0 ? { ...textdraw, outline: 2 } : textdraw) }));
    vi.runAllTimers();

    expect(view().state.selection.main.head).toBe(shown().indexOf("Banks") + "Banks".length);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().redo();
    vi.runAllTimers();

    expect(shown()).toContain("outline: 2;");
    expect(view().state.selection.main.head).toBeLessThan(shown().indexOf("title"));
  });

  it("should leave the caret where somebody types between two TextDraws that both have a line more, as with a prefab that has two copies", () => {
    useDocumentStore.getState().change("Add text", document => ({ ...document, textdraws: [...document.textdraws, createTextDraw({ id: "last", name: "last" })] }));
    vi.runAllTimers();
    type("text: \"Bank", "s");
    useDocumentStore.getState().change("Update Card", document => ({ ...document, textdraws: document.textdraws.map((textdraw, index) => index === 1 ? textdraw : { ...textdraw, outline: 2 }) }));
    vi.runAllTimers();

    expect(shown().match(/outline: 2;/g)).toHaveLength(2);
    expect(view().state.selection.main.head).toBe(shown().indexOf("Banks") + "Banks".length);
  });

  it("should leave each of several carets where it types something of a copy of a prefab over, which is written over all of them as its own", () => {
    type("use-box: true;", " text: \"Box\";");
    becomeCopy();
    view().dispatch({ selection: EditorSelection.create(["text: \"Box", "text: \"Bank"].map(find => EditorSelection.cursor(shown().indexOf(find) + find.length))) });
    view().dispatch({ ...view().state.replaceSelection("s"), userEvent: "input.type" });
    view().dispatch({ ...view().state.replaceSelection("y"), userEvent: "input.type" });

    expect(shown().match(/own: "text";/g)).toHaveLength(2);
    expect(useDocumentStore.getState().history.present.state.textdraws).toMatchObject([{ text: "Boxsy", own: ["text"] }, { text: "Banksy", own: ["text"] }]);
    expect(view().state.selection.ranges.map(({ head }) => shown().slice(head - 6, head))).toEqual(["\"Boxsy", "Banksy"]);
  });

  it("should take which part of a prefab something is once the caret has left the line, and take nothing out of the text for a name on the way that another one has", () => {
    becomeCopy();

    const { history } = useDocumentStore.getState();
    const parts = (): Array<string | undefined> => useDocumentStore.getState().history.present.state.textdraws.map(({ part }) => part);

    type("part: \"title", "back", 5);
    vi.runAllTimers();

    expect(shown().match(/part: "back";/g)).toHaveLength(2);
    expect(useDocumentStore.getState().history).toBe(history);

    type("title {\n    part: \"back", "2");
    vi.runAllTimers();

    expect(parts()).toEqual(["back", "title"]);

    view().dispatch({ selection: { anchor: shown().indexOf("text:") } });

    expect(parts()).toEqual(["back", "back2"]);
    expect(shown()).toContain("prefab-without: \"title\";");
    expect(useDocumentStore.getState().history.past).toHaveLength(history.past.length + 1);
  });

  it("should leave a copy of a prefab one as what it is of is typed over, and as the name of that line is broken and mended", () => {
    becomeCopy();

    const { history } = useDocumentStore.getState();
    const text = shown();

    type("prefab: \"Card\" \"p\"", "", 3);
    vi.runAllTimers();
    type("prefab: \"Card\" ", "\"p\"");
    type("part", "", 1);
    vi.runAllTimers();
    type("    par", "t");
    view().dispatch({ selection: { anchor: 0 } });

    expect(shown()).toBe(text);
    expect(useDocumentStore.getState().history).toBe(history);
  });

  it("should take the line once the focus goes elsewhere as well, or it is ended, and one that is taken out at once", () => {
    const part = (): string | undefined => useDocumentStore.getState().history.present.state.textdraws[1]?.part;

    becomeCopy();
    type("part: \"title", "2");

    expect(part()).toBe("title");

    view().contentDOM.dispatchEvent(new FocusEvent("blur"));

    expect(part()).toBe("title2");

    type("    part: \"title2\";\n", "", 20);

    expect(part()).toBeUndefined();

    type("title {\n", "    part: \"title\";\n");

    expect(part()).toBe("title");
  });

  it("should leave a line that means nothing where it is for as long as it is typed, as what is the own of something that is no part", () => {
    type("text: \"Bank\";", "\n    own:");
    type("\n    own:", " \"");
    type("own: \"", "color\"");

    expect(shown()).toContain("\n    own: \"color\"\n");

    view().dispatch({ selection: { anchor: 0 } });

    expect(shown()).toBe(SOURCE);
  });

  it("should show what is done on the canvas where it changed, and nothing of it as typed", () => {
    const { past } = useDocumentStore.getState().history;

    useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, position: { x: 108, y: 104 } })) }));

    expect(shown()).toBe(SOURCE.replace("use-box: true;", "use-box: true;\n    position: 8 4;").replace("color: $gold;", "color: $gold;\n    position: 8 4;"));
    expect(useDocumentStore.getState().history.past).toHaveLength(past.length + 1);
  });

  it("should have what is still being written written before something is typed, so that neither is lost", () => {
    let time = performance.now();
    const clock = vi.spyOn(performance, "now").mockImplementation(() => time += 1000);

    useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, outline: 2 })) }));

    expect(shown()).toBe(SOURCE);

    parent.querySelector(".cm-content")?.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
    clock.mockRestore();

    expect(shown().match(/outline: 2;/g)).toHaveLength(2);

    type("Bank", "s");

    expect(useDocumentStore.getState().history.present.state.textdraws).toMatchObject([{ outline: 2 }, { outline: 2, text: "Banks" }]);
  });

  it("should have the document say what is half typed as well once the focus goes elsewhere", () => {
    type("title {", "", 1);

    expect(useSheetStore.getState().draft).not.toBeNull();
    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);

    view().contentDOM.dispatchEvent(new FocusEvent("blur"));

    expect(useSheetStore.getState().draft).toBeNull();
    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
  });

  it("should show the text of a step that is undone", () => {
    type("Bank", "s");
    useDocumentStore.getState().undo();

    expect(shown()).toBe(SOURCE);
  });

  it("should start anew with the text of another project", () => {
    view().dispatch({ selection: { anchor: 20 } });
    useSheetStore.getState().open("other { }\n");
    useDocumentStore.getState().open(createDocument({ name: "Other", textdraws: [createTextDraw({ id: "other", name: "other" })] }));

    expect(shown()).toBe("other { }\n");
    expect(view().state.selection.main.head).toBe(0);
  });

  it("should select the TextDraw of the rule the caret goes to, and mark its lines", () => {
    view().dispatch({ selection: { anchor: SOURCE.indexOf("use-box") } });

    expect(useDocumentStore.getState().selection).toEqual(["back"]);
    expect(marked()).toEqual(["  back {", "    use-box: true;", "  }"]);
  });

  it("should mark what is selected elsewhere, without the focus and the caret, and unfold it", () => {
    const start = SOURCE.indexOf("title");

    view().dispatch({ selection: { anchor: start } });
    foldCode(view());

    expect(foldedRanges(view().state).size).toBe(1);

    useDocumentStore.getState().select(["back"]);
    useDocumentStore.getState().select(["title"]);
    vi.runAllTimers();

    expect(foldedRanges(view().state).size).toBe(0);
    expect(marked()[0]).toBe("  title {");
    expect(view().state.selection.main.head).toBe(start);
    expect(parent.contains(document.activeElement)).toBe(false);
  });

  it("should stay as it is while the focus is in it, whatever is selected elsewhere, and only mark it", () => {
    view().dispatch({ selection: { anchor: SOURCE.indexOf("title") } });
    foldCode(view());
    view().focus();
    useDocumentStore.getState().select(["back"]);
    useDocumentStore.getState().select(["title"]);
    vi.runAllTimers();

    expect(view().hasFocus).toBe(true);
    expect(foldedRanges(view().state).size).toBe(1);
    expect(marked()[0]).toContain("title {");
  });

  it("should fold a rule and a group where they open", () => {
    const { state } = view();
    const fold = (find: string): { from: number; to: number } | null => {
      const line = state.doc.lineAt(SOURCE.indexOf(find));

      return foldable(state, line.from, line.to);
    };

    expect(fold("@group")).toEqual({ from: SOURCE.indexOf("{") + 1, to: SOURCE.lastIndexOf("}") });
    expect(fold("title")).toEqual({ from: SOURCE.indexOf("title {") + 7, to: SOURCE.indexOf("  }\n}") + 2 });
    expect(fold("origin")).toBeNull();
  });

  it("should tell what is wrong with its line and its TextDraw, on the line that is typed once the typing rests", () => {
    type("$gold;", " red", 1);
    type("true;", "tru;", 5);

    expect(problems.map(({ line, name }) => [line, name])).toEqual([[12, "title"]]);

    vi.advanceTimersByTime(SHEET_PAUSE);

    expect(problems.map(({ line, name }) => [line, name])).toEqual([[7, "back"], [12, "title"]]);
    expect(parent.querySelectorAll(".cm-fault")).toHaveLength(2);
    expect(parent.querySelectorAll(".cm-lineNumbers .cm-fault-line")).toHaveLength(2);

    field.goTo(problems[1]!);

    expect(view().state.sliceDoc(view().state.selection.main.from, view().state.selection.main.to)).toBe("red");
  });

  it("should write the colors that are picked for a color of the text, as steps the user can undo", () => {
    parent.querySelector<HTMLElement>(".cm-swatch")?.click();

    expect(picked?.color).toBe(0xF2C14EFF);
    expect(picked?.place()).toBeInstanceOf(DOMRect);

    const { length } = useDocumentStore.getState().history.past;

    field.paint(0x112233FF, "one");
    field.paint(0x11223380, "one");

    expect(shown()).toContain("$gold: #11223380;");
    expect(useDocumentStore.getState().history.past).toHaveLength(length + 1);
    expect(useDocumentStore.getState().history.present.state.textdraws[1]?.color).toBe(0x11223380);

    field.paint(0x112233FF, "two");

    expect(useDocumentStore.getState().history.past).toHaveLength(length + 2);

    field.endColor();
    field.paint(0, "three");

    expect(shown()).toContain("$gold: #112233FF;");
  });

  it("should write each color of a drag over the one before it in a copy of a prefab as well, where the first is written over it as its own", () => {
    becomeCopy();
    parent.querySelector<HTMLElement>(".cm-swatch")?.click();
    field.paint(0x112233FF, "one");
    field.paint(0x223344FF, "one");
    field.paint(0x33445566, "one");

    expect(shown()).toContain("own: \"color\";");
    expect(shown().match(/#.*/g)).toEqual(["#33445566;"]);
    expect(useDocumentStore.getState().history.present.state.textdraws[1]).toMatchObject({ color: 0x33445566, own: ["color"] });
  });

  it("should write the color a drag began at the way it was written, whatever the drag went through", () => {
    parent.querySelector<HTMLElement>(".cm-swatch")?.click();
    field.paint(0x11223380, "one");
    field.paint(0x112233FF, "one");

    expect(shown()).toContain("$gold: #112233;");

    field.paint(0xF2C14EFF, "one");

    expect(shown()).toBe(SOURCE);
  });

  it("should indent a new line as the one before it, and one step more in a block that opens", () => {
    view().dispatch({ selection: { anchor: SOURCE.indexOf("use-box: true;") + 14 } });
    press("Enter");
    view().dispatch({ changes: { from: view().state.selection.main.head, insert: "x" } });

    expect(shown()).toContain("    use-box: true;\n    x\n  }");

    view().dispatch({ selection: { anchor: shown().indexOf("title {") + 7 } });
    press("Enter");
    view().dispatch({ changes: { from: view().state.selection.main.head, insert: "y" } });

    expect(shown()).toContain("  title {\n    y\n    text:");
  });

  it("should show what a TextDraw looks like for as long as the text has none", () => {
    expect(parent.querySelector(".cm-sample")).toBeNull();

    useDocumentStore.getState().change("Delete", document => ({ ...document, textdraws: [] }));

    expect(parent.querySelector(".cm-sample")?.textContent).toContain("title {");
  });

  it("should undo a step of the document when the browser is asked to undo what was typed", () => {
    type("Bank", "s");

    const event = new InputEvent("beforeinput", { inputType: "historyUndo", bubbles: true, cancelable: true });

    parent.querySelector(".cm-content")?.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(shown()).toBe(SOURCE);
  });

  describe("asked to take the keys", () => {
    /**
     * @description
     * Take the field away and put another in its place, as the panel does when it is closed and opened again
     *
     * @param between - What is done in between
     */
    const reopen = (between: () => void = () => {}): void => {
      field.dispose();
      between();
      field = attachSheet(parent, { onProblems: () => {}, onColor: () => {} });
      vi.runAllTimers();
    };

    it("should leave them where they are unless it is, also with the caret where it was", () => {
      view().dispatch({ selection: { anchor: 5 } });
      reopen();

      expect(view().hasFocus).toBe(false);
      expect(view().state.selection.main.head).toBe(5);
    });

    it("should have the caret at the end of the text where nobody put it anywhere, and select nothing by that", () => {
      reopen(() => useSheetStore.getState().ask());

      expect(document.activeElement).toBe(view().contentDOM);
      expect(view().state.selection.main.head).toBe(SOURCE.length);
      expect(useDocumentStore.getState().selection).toEqual([]);
      expect(useSheetStore.getState().asked).toBeNull();
    });

    it("should go on with what was typed for the field before it was there, where the caret was in that", () => {
      reopen(() => useSheetStore.getState().ask("last {}", 1));

      expect(shown()).toBe(`${SOURCE}last {}`);
      expect(view().state.selection.main.head).toBe(SOURCE.length + 6);
    });

    it("should take what was typed for the field before it was there, and leave the keys where they went since", () => {
      reopen(() => {
        useSheetStore.getState().ask("last {}", 1);
        useSheetStore.getState().letGo();
      });

      expect(shown()).toBe(`${SOURCE}last {}`);
      expect(view().hasFocus).toBe(false);
      expect(useSheetStore.getState().asked).toBeNull();
    });

    it("should have the caret where it was, in what became of the text since", () => {
      const at = SOURCE.indexOf("color: $gold");

      view().dispatch({ selection: { anchor: at } });
      reopen(() => {
        useDocumentStore.getState().change("Delete", document => ({ ...document, textdraws: document.textdraws.slice(1) }));
        useSheetStore.getState().ask();
      });

      expect(shown()).not.toContain("back {");
      expect(shown().slice(view().state.selection.main.head)).toMatch(/^color: \$gold/);
    });

    it("should have the caret where it was as well when what was done on the canvas is still being written as it opens", () => {
      let time = 0;

      view().dispatch({ selection: { anchor: SOURCE.indexOf("text: \"Bank\"") } });
      reopen(() => {
        useSettingsStore.getState().togglePanel(EPanel.SHEET);
        useDocumentStore.getState().change("Move", document => ({ ...document, textdraws: document.textdraws.map(textdraw => (textdraw.id === "title" ? { ...textdraw, position: { x: 101, y: 100 } } : textdraw)) }));

        // On a slow machine it takes more than one slice of time, and the field is there before the last of them.
        const clock = vi.spyOn(performance, "now").mockImplementation(() => (time += 1000));

        useSettingsStore.getState().togglePanel(EPanel.SHEET);
        clock.mockRestore();
        useSheetStore.getState().ask();
      });

      expect(document.activeElement).toBe(view().contentDOM);
      expect(shown()).toContain("position: 1 0;");
      expect(shown().slice(view().state.selection.main.head)).toMatch(/^text: "Bank"/);
    });

    it("should go on with what was typed for it while it was on its way, as something that was typed in it", () => {
      reopen(() => useSheetStore.getState().ask("sign { text: \"Hi\"; }"));

      expect(shown()).toBe(`${SOURCE}sign { text: "Hi"; }`);
      expect(view().state.selection.main.head).toBe(shown().length);
      expect(useDocumentStore.getState().history.present.state.textdraws.map(({ name }) => name)).toContain("sign");
    });

    it("should take them while it shows already, and once the tab it is on shows", () => {
      useSheetStore.getState().ask();

      expect(document.activeElement).toBe(view().contentDOM);

      view().contentDOM.blur();
      parent.hidden = true;
      useSheetStore.getState().ask();

      expect(document.activeElement).not.toBe(view().contentDOM);

      parent.hidden = false;
      vi.runAllTimers();

      expect(document.activeElement).toBe(view().contentDOM);
    });
  });

  describe("of a project that is left for another", () => {
    const OTHER = createDocument({ name: "two", textdraws: [createTextDraw({ id: "back", name: "back" })] });

    /**
     * @description
     * Open a project that was kept with the text, type in it, and fold a part of it
     */
    function work(): void {
      const { textdraws } = useDocumentStore.getState().history.present.state;

      showProject("one", createProject(createDocument({ name: "Bank", textdraws }), { sheet: SOURCE }));
      type("Bank", "s");
      view().dispatch({ selection: { anchor: SOURCE.indexOf("back {") + 2 } });
      foldCode(view());
      view().dispatch({ selection: { anchor: SOURCE.indexOf("$gold") + 1 } });
    }

    /**
     * @description
     * Count the parts of the text that are folded
     *
     * @returns How many there are
     */
    function countFolds(): number {
      let count = 0;

      foldedRanges(view().state).between(0, view().state.doc.length, () => {
        count++;
      });

      return count;
    }

    it("should be there as it was left, with its caret and its folds, and have nothing of the other", () => {
      work();
      leaveFor(OTHER);

      expect(shown()).toBe("@name \"two\";\n\nback { }\n".replace("back { }", shown().split("\n").slice(2, -1).join("\n")));
      expect(shown()).not.toContain("title");
      expect(countFolds()).toBe(0);

      void goToTab("one");

      expect(shown()).toBe(SOURCE.replace("Bank", "Banks"));
      expect(view().state.selection.main.head).toBe(SOURCE.indexOf("$gold") + 1);
      expect(countFolds()).toBe(1);
      expect(problems).toEqual([]);
    });

    it("should go on from there: what is typed is a step of its own, in the project it is typed in", () => {
      work();

      const steps = useDocumentStore.getState().history.past.length;

      leaveFor(OTHER);
      void goToTab("one");
      type("Banks", "!");

      expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);
      expect(useDocumentStore.getState().history.present.state.textdraws[1]?.text).toBe("Banks!");

      void goToTab("two");

      expect(useDocumentStore.getState().history.past).toEqual([]);
    });

    it("should have its caret and its folds in another field too, once the panel was closed and opened again meanwhile", () => {
      work();
      leaveFor(OTHER);
      field.dispose();
      field = attachSheet(parent, { onProblems: () => {}, onColor: () => {} });
      void goToTab("one");

      expect(view().state.selection.main.head).toBe(SOURCE.indexOf("$gold") + 1);
      expect(countFolds()).toBe(1);

      type("Banks", "!");

      expect(useDocumentStore.getState().history.present.state.textdraws[1]?.text).toBe("Banks!");
    });
  });
});
