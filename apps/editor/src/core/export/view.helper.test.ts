import type { SelectionRange } from "@codemirror/state";
import type { ITextDraw } from "@satd/model";

import type { IScriptFieldView } from "../types/script.type.ts";

import { openSearchPanel, searchPanelOpen } from "@codemirror/search";
import { EditorView } from "@codemirror/view";
import { createDocument, createTextDraw, ESeverity } from "@satd/model";
import { EPawnTarget, exportPawn } from "@satd/pawn";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useScriptStore } from "../../state/script.state.ts";
import { leaveFor } from "../../test/tabs.ts";
import { SCRIPT_LIGHT, SCRIPT_REFUSAL, SCRIPT_REFUSAL_TIME } from "../consts/script.const.ts";
import { EReach } from "../enums/reach.enum.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { holdScript } from "./live.helper.ts";
import { attachScript } from "./view.helper.ts";



const TEXTDRAWS = [
  createTextDraw({ id: "a", name: "Clock", text: "12:00", outline: 1 }),
  createTextDraw({ id: "b", name: "Logo", text: "Bank", letterSize: { x: 0.3, y: 1.4 } }),
  createTextDraw({ id: "c", name: "my td", text: "Shop" }),
];

let parent: HTMLElement;
let field: IScriptFieldView;
let release: () => void;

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
 * Read the code the field shows
 *
 * @returns The code
 */
function shown(): string {
  return view().state.doc.toString();
}

/**
 * @description
 * Find where some code stands in the field
 *
 * @param text - The code
 * @returns The place of its first letter
 */
function at(text: string): number {
  return shown().indexOf(text);
}

/**
 * @description
 * Read the lines that have something about them
 *
 * @param name - The class of what they have
 * @returns What each holds
 */
function lines(name: string): Array<string | null> {
  return Array.from(parent.querySelectorAll(`.cm-line.${name}`), line => line.textContent);
}

/**
 * @description
 * Read the lines that have just changed
 *
 * @returns What each holds
 */
function lit(): Array<string | null> {
  return Array.from(parent.querySelectorAll(".cm-lit, .cm-lit-again"), line => line.textContent);
}

/**
 * @description
 * Change a TextDraw of the document
 *
 * @param id - Its id
 * @param change - What of it changes
 */
function set(id: string, change: Partial<ITextDraw>): void {
  useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, ...change } : textdraw) }));
  vi.advanceTimersByTime(17);
}

/**
 * @description
 * Press the mouse button on the line some code stands on
 *
 * @param text - The code
 * @param keys - The keys that are held with it, none unless given
 */
function press(text: string, keys: MouseEventInit = {}): void {
  const line = Array.from(parent.querySelectorAll(".cm-line")).find(candidate => candidate.textContent.includes(text));

  // After a touch the editor of code leaves the caret to the browser, which has none here.
  view().contentDOM.dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true }), { targetTouches: [] }));
  line?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0, ...keys }));
}

/**
 * @description
 * Take the field out of the page, and put another in its place
 *
 * @param selects - Whether the code and the canvas have one selection
 */
function attach(selects: boolean): void {
  field.dispose();
  field = attachScript(parent, {
    selects,
    drawMark: (severity) => {
      const icon = document.createElement("i");

      icon.dataset.severity = String(severity);

      return icon;
    },
  });
}

describe("the field of the exported code", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: TEXTDRAWS }));
    release = holdScript();
    parent = document.createElement("div");
    document.body.append(parent);
    field = { goTo: () => {}, dispose: () => {} };
    attach(true);
    vi.runAllTimers();
  });

  afterEach(() => {
    field.dispose();
    release();
    parent.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should show the code, under a name, in its colors, and as something that is read", () => {
    const content = parent.querySelector(".cm-content");

    expect(shown()).toBe(exportPawn(TEXTDRAWS).code);
    expect(content?.getAttribute("aria-label")).toBe("Exported code");
    expect(content?.getAttribute("aria-readonly")).toBe("true");
    expect(content?.hasAttribute("data-settled")).toBe(true);
    expect(parent.querySelector(".text-code-function")?.textContent).toBe("TextDrawCreate");
  });

  it("should have the rows of a line start to the right of it, and hold what it is indented by together with its first letter", () => {
    useExportStore.getState().setPawn({ functions: true });
    vi.advanceTimersByTime(17);

    const [outside, inside] = ["stock CreateGlobalTextDraws()", "Logo = "].map(text => Array.from(parent.querySelectorAll<HTMLElement>(".cm-line")).find(line => line.textContent.includes(text)));

    expect(outside?.querySelector(".cm-indent")).toBeNull();
    expect(outside?.getAttribute("style")).toBeNull();
    expect(inside?.querySelector(".cm-indent")?.textContent).toBe("\tL");
    expect(inside?.getAttribute("style")).toContain("text-indent: -8ch");
  });

  it("should say so while there is nothing to write", () => {
    useDocumentStore.getState().change("Clear", document => ({ ...document, textdraws: [] }));
    vi.advanceTimersByTime(17);

    expect(shown()).toBe("");
    expect(parent.querySelector(".cm-placeholder")?.textContent).toContain("There is no code yet");
  });

  describe("what changes", () => {
    it("should be written where it differs, with what is selected and searched in the code as it was", () => {
      const start = at("Logo = ");

      openSearchPanel(view());
      view().dispatch({ selection: { anchor: start, head: start + 4 } });
      set("a", { position: { x: 100, y: 0 }, shadow: 0 });

      expect(shown()).toBe(exportPawn(useDocumentStore.getState().history.present.state.textdraws).code);

      const { from, to } = view().state.selection.main;

      expect(view().state.sliceDoc(from, to)).toBe("Logo");
      expect(searchPanelOpen(view().state)).toBe(true);
    });

    it("should be lit for a moment, and nothing else be", () => {
      expect(lit()).toEqual([]);

      set("b", { position: { x: 12, y: 0 }, shadow: 0 });

      expect(lit()).toEqual(["Logo = TextDrawCreate(12.0, 0.0, \"Bank\");", "TextDrawSetShadow(Logo, 0);"]);

      vi.advanceTimersByTime(SCRIPT_LIGHT * 2);

      expect(lit()).toEqual([]);
    });

    it("should stay lit for as long as it goes on changing, and go out once", () => {
      set("b", { position: { x: 1, y: 0 } });

      const names = [parent.querySelector(".cm-lit, .cm-lit-again")?.className];

      for (let x = 2; x < 6; x++) {
        vi.advanceTimersByTime(SCRIPT_LIGHT * 0.4);
        set("b", { position: { x, y: 0 } });
        names.push(parent.querySelector(".cm-lit, .cm-lit-again")?.className);

        expect(lit()).toEqual([`Logo = TextDrawCreate(${x}.0, 0.0, "Bank");`]);
      }

      // Each time under the other of its two names, which is what starts the light anew.
      expect(names.every((name, index) => index === 0 || name !== names[index - 1])).toBe(true);
    });

    it("should not be lit when it is other code: of another project, of what is selected, or of what changed while the code showed nowhere", () => {
      useProjectStore.getState().open("other");
      useDocumentStore.getState().open(createDocument({ name: "Shop", textdraws: [createTextDraw({ id: "a", name: "Clock" })] }));
      vi.advanceTimersByTime(17);

      expect(shown()).toBe(exportPawn(useDocumentStore.getState().history.present.state.textdraws).code);
      expect(lit()).toEqual([]);

      useScriptStore.getState().drop();
      release();
      set("a", { outline: 4 });

      expect(shown()).not.toContain("TextDrawSetOutline(Clock, 4);");

      release = holdScript();

      expect(shown()).toContain("TextDrawSetOutline(Clock, 4);");
      expect(lit()).toEqual([]);
    });

    it("should be the lines an option writes in another way", () => {
      useExportStore.getState().setPawn({ target: EPawnTarget.SAMP, setters: "all" });
      vi.advanceTimersByTime(17);

      expect(shown()).toBe(exportPawn(TEXTDRAWS, { target: EPawnTarget.SAMP, setters: "all" }).code);
    });
  });

  describe("the selection", () => {
    it("should mark the lines of what is selected, wherever it is, and move the focus nowhere", () => {
      useDocumentStore.getState().select(["b"]);
      vi.runAllTimers();

      expect(lines("cm-picked")).toEqual(["Logo = TextDrawCreate(0.0, 0.0, \"Bank\");", "TextDrawLetterSize(Logo, 0.3, 1.4);"]);
      expect(view().hasFocus).toBe(false);

      set("b", { outline: 2 });

      expect(lines("cm-picked")).toContain("TextDrawSetOutline(Logo, 2);");

      useDocumentStore.getState().select([]);

      expect(lines("cm-picked")).toEqual([]);
    });

    it("should select the TextDraw whose lines are clicked, and add to the selection as the layers do", () => {
      press("TextDrawSetOutline(Clock");

      expect(useDocumentStore.getState().selection).toEqual(["a"]);

      press("my_td = ", { ctrlKey: true });

      expect(useDocumentStore.getState().selection).toEqual(["a", "c"]);

      press("Logo = ");
      press("Clock = ", { shiftKey: true });

      expect(useDocumentStore.getState().selection).toEqual(["b", "a"]);
    });

    it("should leave the selection as it is for a line that is of none, and for the other buttons", () => {
      press("Logo = ");
      press("new Text:Clock;");
      press("Clock = ", { button: 2 });

      expect(useDocumentStore.getState().selection).toEqual(["b"]);
    });

    it("should leave the selection as it is with Control held on a Mac, where that is a right click", () => {
      press("Logo = ");
      vi.stubGlobal("navigator", { platform: "MacIntel" });
      press("Clock = ", { ctrlKey: true });
      vi.unstubAllGlobals();

      expect(useDocumentStore.getState().selection).toEqual(["b"]);
    });

    it("should go along with a caret the keyboard moves, and not with code that is selected to be copied", () => {
      view().dispatch({ selection: { anchor: at("Logo = ") }, userEvent: "select" });

      expect(useDocumentStore.getState().selection).toEqual(["b"]);

      view().dispatch({ selection: { anchor: 0, head: at("Clock = ") + 3 }, userEvent: "select" });

      expect(useDocumentStore.getState().selection).toEqual(["b"]);
    });

    it("should bring the lines of what is selected elsewhere into view, once they are there, and move nothing for its own clicks", () => {
      const scroll = vi.spyOn(EditorView, "scrollIntoView");

      press("Logo = ");
      vi.runAllTimers();

      expect(scroll).not.toHaveBeenCalled();

      useDocumentStore.getState().change("Add", document => ({ ...document, textdraws: [...document.textdraws, createTextDraw({ id: "d", name: "Fuel" })] }), null, ["d"]);
      vi.runAllTimers();

      expect(scroll).toHaveBeenCalledOnce();
      expect(lines("cm-picked")).toEqual(["Fuel = TextDrawCreate(0.0, 0.0, \"_\");"]);
    });

    it("should bring what is selected into view again once newer code shows, which was on its way as it was selected", () => {
      const scroll = vi.spyOn(EditorView, "scrollIntoView");

      useDocumentStore.getState().select(["c"]);
      useExportStore.getState().setPawn({ functions: true });
      vi.runAllTimers();

      const [range] = scroll.mock.calls.at(-1) ?? [];

      expect(scroll).toHaveBeenCalledTimes(2);
      expect(view().state.sliceDoc((range as SelectionRange).from).trimStart().startsWith("my_td = ")).toBe(true);

      // It is there now: what is written from here on leaves the scroll where it is.
      set("a", { text: "13:00" });
      vi.runAllTimers();

      expect(scroll).toHaveBeenCalledTimes(2);
    });

    it("should bring the TextDraw that is added to the selection into view, and none when one is taken out of it", () => {
      const scroll = vi.spyOn(EditorView, "scrollIntoView");

      useDocumentStore.getState().select(["c"]);
      vi.runAllTimers();
      useDocumentStore.getState().select(["c", "a"]);
      vi.runAllTimers();

      expect(scroll.mock.calls.map(([range]) => view().state.sliceDoc((range as SelectionRange).from, (range as SelectionRange).from + 5))).toEqual(["my_td", "Clock"]);

      useDocumentStore.getState().select(["c"]);
      vi.runAllTimers();

      expect(scroll).toHaveBeenCalledTimes(2);
    });

    it("should select from all of the code though only what is selected is asked for, while nothing is", () => {
      useScriptStore.getState().setReach(EReach.SELECTED);
      vi.runAllTimers();
      press("Logo = ");
      vi.runAllTimers();

      expect(useDocumentStore.getState().selection).toEqual(["b"]);
      expect(shown()).toBe(exportPawn(TEXTDRAWS.slice(1, 2)).code);
      expect(lines("cm-picked")).toEqual([]);
    });

    it("should bring what was selected while the code showed nowhere into view once it is back", () => {
      const scroll = vi.spyOn(EditorView, "scrollIntoView");

      release();
      useDocumentStore.getState().select(["c"]);
      vi.runAllTimers();

      expect(scroll).not.toHaveBeenCalled();

      release = holdScript();
      vi.runAllTimers();

      expect(scroll).toHaveBeenCalledOnce();
    });

    it("should be left alone where only what is selected is written, whose lines are all there is", () => {
      useDocumentStore.getState().select(["a", "b"]);
      useScriptStore.getState().setReach(EReach.SELECTED);
      vi.runAllTimers();

      expect(shown()).toBe(exportPawn(TEXTDRAWS.slice(0, 2)).code);
      expect(lines("cm-picked")).toEqual([]);

      press("Logo = ");

      expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);
    });
  });

  describe("what could not be written", () => {
    it("should have a mark beside the first line of its TextDraw, which says it", () => {
      const mark = parent.querySelector<HTMLElement>("[data-slot=code-mark]");

      expect(parent.querySelectorAll("[data-slot=code-mark]")).toHaveLength(1);
      expect(mark?.title).toContain("exported as my_td");
      expect(mark?.querySelector("i")?.dataset.severity).toBe(String(ESeverity.WARNING));
    });

    it("should be gone to, which selects the TextDraw", () => {
      field.goTo("c");

      expect(useDocumentStore.getState().selection).toEqual(["c"]);
      expect(lines("cm-picked")).toEqual(["my_td = TextDrawCreate(0.0, 0.0, \"Shop\");"]);
    });

    it("should be gone to without selecting anything where the code does not, or where it is of the selection alone", () => {
      attach(false);
      press("Logo = ");
      field.goTo("c");

      expect(useDocumentStore.getState().selection).toEqual([]);
      expect(lines("cm-picked")).toEqual(["my_td = TextDrawCreate(0.0, 0.0, \"Shop\");"]);

      attach(true);
      useDocumentStore.getState().select(["b", "c"]);
      useScriptStore.getState().setReach(EReach.SELECTED);
      vi.runAllTimers();
      field.goTo("c");

      expect(useDocumentStore.getState().selection).toEqual(["b", "c"]);
      expect(lines("cm-picked")).toEqual(["my_td = TextDrawCreate(0.0, 0.0, \"Shop\");"]);
    });
  });

  describe("what is typed in it", () => {
    /**
     * @description
     * Read what is said at the caret
     *
     * @returns What is said, or null when nothing is
     */
    const said = (): string | null => parent.querySelector(".cm-refusal")?.textContent ?? null;

    /**
     * @description
     * Paste in the field or cut from it, which has the focus while that is done
     *
     * @param type - What is done, as the browser calls it
     */
    const send = (type: "cut" | "paste"): void => {
      const focus = vi.spyOn(document, "activeElement", "get").mockReturnValue(view().contentDOM);

      view().contentDOM.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
      focus.mockRestore();
    };

    it("should change nothing, and be answered with where the code can be changed, for a moment", () => {
      const before = shown();
      const event = new InputEvent("beforeinput", { inputType: "insertText", data: "x", bubbles: true, cancelable: true });

      view().contentDOM.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
      expect(shown()).toBe(before);
      expect(said()).toBe(SCRIPT_REFUSAL);
      expect(parent.querySelector("[aria-live]")?.textContent).toContain(SCRIPT_REFUSAL);

      vi.advanceTimersByTime(SCRIPT_REFUSAL_TIME);

      expect(said()).toBeNull();
    });

    it("should be answered for what is pasted too, until the caret goes elsewhere or the field is left", () => {
      send("paste");

      expect(said()).toBe(SCRIPT_REFUSAL);

      view().dispatch({ selection: { anchor: 4 } });

      expect(said()).toBeNull();

      send("paste");
      view().contentDOM.dispatchEvent(new FocusEvent("blur"));

      expect(said()).toBeNull();
    });

    it("should be answered for what is cut, which is copied and stays, until Escape is pressed", () => {
      const before = shown();

      send("cut");

      expect(said()).toBe(SCRIPT_REFUSAL);
      expect(shown()).toBe(before);

      view().contentDOM.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

      expect(said()).toBeNull();
    });
  });

  it("should show code whose lines end the way Windows ends them line for line, and copy it the way it is written", () => {
    useExportStore.getState().setPawn({ lineEnding: "\r\n" });
    vi.advanceTimersByTime(17);

    expect(shown()).toBe(exportPawn(TEXTDRAWS).code);

    const copied = view().state.facet(EditorView.clipboardOutputFilter).reduce((text, filter) => filter(text, view().state), shown());

    expect(copied).toBe(exportPawn(TEXTDRAWS, { lineEnding: "\r\n" }).code);
  });

  it("should show the code of a project where it was left as that is gone back to, and that of another from its first line", () => {
    leaveFor(createDocument({ name: "one", textdraws: TEXTDRAWS }));
    vi.advanceTimersByTime(17);
    view().dispatch({ selection: { anchor: 3, head: at("Shop") } });

    const head = at("Shop");
    const code = shown();

    leaveFor(createDocument({ name: "two", textdraws: TEXTDRAWS.slice(0, 1) }));
    vi.advanceTimersByTime(17);

    expect(shown()).not.toContain("Shop");
    expect(view().state.selection.main.head).toBe(0);

    void goToTab("one");

    expect(shown()).toBe(code);
    expect(view().state.selection.main).toMatchObject({ anchor: 3, head });
  });
});
