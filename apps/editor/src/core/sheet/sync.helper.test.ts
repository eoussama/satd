import type { IDocument } from "@satd/model";
import type { MockInstance } from "vitest";

import type { TSheetTab } from "../enums/sheet-tab.enum.ts";
import type { ISheetTyping } from "../types/sheet.type.ts";

import { parseSheet, printSheet } from "@satd/dsl";
import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw, groupMembers } from "@satd/model";
import { EAxis } from "@satd/snap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { SHEET_LIVE, SHEET_MANY, SHEET_MISSES, SHEET_PAUSE, SHEET_REST, SHEET_SETTLE } from "../consts/sheet.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { getGuides, withGuides } from "../guide/keep.helper.ts";
import { findChange } from "./diff.helper.ts";
import { OUTDATED_NOTE } from "./note.helper.ts";
import { pickFromSheet, settleSheet, settleSheetSoon, typeSheet, watchSheet } from "./sync.helper.ts";



/**
 * @description
 * A text as a person writes one, with a comment, a named value and a group
 */
const SOURCE = `$gold: #F2C14E;

// The panel.
@group panel {
  origin: 100 100;

  back { use-box: true; }
  title {
    text: "Bank";
    position: 8 4;  // inside
    color: $gold;
  }
}
`;

let stop: () => void = () => {};

/**
 * @description
 * Read the text as it is shown: what is typed, or what the document says
 *
 * @returns The text
 */
function text(): string {
  const { draft, said } = useSheetStore.getState();

  return draft?.source ?? said?.reading.source ?? "";
}

/**
 * @description
 * Read the ids of the TextDraws of the document
 *
 * @returns The ids
 */
function ids(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id);
}

/**
 * @description
 * Read a TextDraw of the document
 *
 * @param id - Its id
 * @returns The TextDraw
 */
function find(id: string) {
  return useDocumentStore.getState().history.present.state.textdraws.find(textdraw => textdraw.id === id);
}

/**
 * @description
 * Count the steps there are to undo
 *
 * @returns How many
 */
function steps(): number {
  return useDocumentStore.getState().history.past.length;
}

/**
 * @description
 * Type something in the text, in place of something it has
 *
 * @param before - What is replaced, or what stands right before the caret when nothing is
 * @param after - What stands there then
 * @param how - How it is typed, letter by letter unless given
 */
function type(before: string, after: string, how: Partial<ISheetTyping> = {}): void {
  const source = text().replace(before, () => after);
  const change = findChange(text(), source)!;
  const caret = change.start + change.text.length;

  typeSheet(source, change, { key: null, joins: true, from: caret, to: caret, ...how });
}

/**
 * @description
 * Open a project with a text, and the panel that shows it
 *
 * @param source - The text
 */
function open(source: string = SOURCE): void {
  useSettingsStore.getState().togglePanel(EPanel.SHEET);
  stop = watchSheet();
  type(text(), source, { joins: false });
  vi.advanceTimersByTime(SHEET_PAUSE);
}

describe("the text and the document", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  describe("a project without a text", () => {
    it("should have none until the panel shows it, and then be printed", () => {
      stop = watchSheet();
      useDocumentStore.getState().change("Add", document => createDocument({ name: document.name, textdraws: [createTextDraw({ id: "a", name: "a", shadow: 1 })] }));

      expect(useSheetStore.getState().said).toBeNull();

      useSettingsStore.getState().togglePanel(EPanel.SHEET);

      expect(text()).toBe("@name \"Untitled\";\n\na {\n  shadow: 1;\n}\n");
      expect(useSheetStore.getState().typed).toBeNull();
    });

    it("should be printed again after the panel was closed, as long as nothing of it was typed", () => {
      stop = watchSheet();
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      useSettingsStore.getState().togglePanel(EPanel.SHEET);

      expect(useSheetStore.getState().said).toBeNull();
    });
  });

  describe("a project with a text", () => {
    it("should begin with it, whether the panel shows or not", () => {
      stop = watchSheet();
      useSheetStore.getState().open("// Mine\na { }\n");
      useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a" })] }));

      expect(text()).toBe("// Mine\na { }\n");
      expect(useSheetStore.getState().typed).not.toBeNull();
      expect(useSheetStore.getState().note).toBeNull();
    });

    it("should bring one that does not say what the document is to it, and tell that", () => {
      stop = watchSheet();
      useSheetStore.getState().open("// Mine\na { shadow: 1; }\nb { }\n");
      useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a", shadow: 3 })] }));

      expect(text()).toBe("// Mine\na { shadow: 3; }\n");
      expect(useSheetStore.getState().note).toBe(OUTDATED_NOTE);
    });
  });

  it("should say nothing of a copy of a project, whose text has the name of the first", () => {
    stop = watchSheet();
    useSheetStore.getState().open("@name \"Bank\";\na { }\n");
    useDocumentStore.getState().open(createDocument({ name: "Bank copy", textdraws: [createTextDraw({ id: "a", name: "a" })] }));

    expect(text()).toBe("@name \"Bank copy\";\na { }\n");
    expect(useSheetStore.getState().note).toBeNull();
  });

  describe("typing", () => {
    it("should make the document what the text says, at once, and select what is typed in", () => {
      open();

      expect(ids()).toEqual(["back", "title"]);
      expect(find("title")).toMatchObject({ text: "Bank", position: { x: 108, y: 104 }, color: 0xF2C14EFF });

      type("Bank", "Banks");

      expect(find("title")?.text).toBe("Banks");
      expect(useDocumentStore.getState().selection).toEqual(["title"]);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Edit as text");
    });

    it("should be one step for letters that follow one another, and another after a pause, elsewhere, and for a paste", () => {
      open();

      const before = steps();

      type("Bank", "Banks");
      type("Banks", "Banks ");
      type("Banks ", "Banks o");

      expect(steps()).toBe(before + 1);

      vi.advanceTimersByTime(SHEET_PAUSE);
      type("Banks o", "Banks of");

      expect(steps()).toBe(before + 2);

      type("8 4", "88 4");

      expect(steps()).toBe(before + 3);

      type("88 4", "880 4", { joins: false });
      type("880 4", "8800 4");

      expect(steps()).toBe(before + 5);
    });

    it("should be one step for what goes on under a key, as a drag over the picker does", () => {
      open();

      const before = steps();

      type("#F2C14E", "#F2C14F", { key: "color-1", joins: false });
      vi.advanceTimersByTime(SHEET_PAUSE * 2);
      type("#F2C14F", "#F2C150", { key: "color-1", joins: false });
      type("#F2C150", "#000000", { key: "color-2", joins: false });

      expect(steps()).toBe(before + 2);
    });

    it("should keep what a TextDraw had while the line that says it is half typed", () => {
      open();

      type("$gold;", "$gol;");
      type("8 4", "8");

      expect(find("title")).toMatchObject({ color: 0xF2C14EFF, position: { x: 108, y: 104 } });
    });

    it("should make a step of a comment too, which an undo takes back", () => {
      open();
      type("// The panel.", "// The panels.");
      useDocumentStore.getState().undo();

      expect(text()).toBe(SOURCE);
    });

    it("should go on with what is hidden and locked under another name", () => {
      open();
      useDocumentStore.getState().setHidden(["title"], true);
      type("title {", "titles {");

      expect(ids()).toEqual(["back", "titles"]);
      expect(useDocumentStore.getState().hidden.has("titles")).toBe(true);
    });

    it("should show a rule that is new though one of its name was hidden and deleted", () => {
      open();
      useDocumentStore.getState().setHidden(["back"], true);
      type("  back { use-box: true; }\n", "", { joins: false });

      expect(ids()).toEqual(["title"]);

      type("  title {", "  back { }\n  title {", { joins: false });

      expect(useDocumentStore.getState().hidden.has("back")).toBe(false);
    });

    it("should go on with what is hidden and locked when a TextDraw the text lost comes back as it was", () => {
      open();
      useDocumentStore.getState().setLocked(["title"], true);
      type("title {", "title ");
      vi.advanceTimersByTime(SHEET_SETTLE);

      expect(ids()).toEqual(["back"]);

      type("title ", "title {");

      expect(ids()).toEqual(["back", "title"]);
      expect(useDocumentStore.getState().locked.has("title")).toBe(true);
    });

    it("should leave TextDraws on the canvas that a half-typed text loses, until the typing has rested", () => {
      open();
      type("title {", "title ");

      expect(ids()).toEqual(["back", "title"]);
      expect(text()).toContain("title \n");

      vi.advanceTimersByTime(SHEET_SETTLE / 2);
      type("title ", "title {");

      expect(ids()).toEqual(["back", "title"]);
      expect(useSheetStore.getState().draft).toBeNull();

      type("title {", "title ");
      vi.advanceTimersByTime(SHEET_SETTLE);

      expect(ids()).toEqual(["back"]);
    });

    it("should let go at once of what is deleted whole", () => {
      open();
      type("  back { use-box: true; }\n", "", { joins: false });

      expect(ids()).toEqual(["title"]);
    });

    it("should read a long text whole only once the typing rests", () => {
      open(`${SOURCE}${"\n// Nothing is said here.".repeat(3000)}`);
      type("#F2C14E;", "#000000;", { joins: false });

      expect(find("title")?.color).toBe(0xF2C14EFF);

      vi.advanceTimersByTime(SHEET_REST);

      expect(find("title")?.color).toBe(0x000000FF);

      type("Bank", "Banks");

      expect(find("title")?.text).toBe("Banks");
    });
  });

  describe("the canvas", () => {
    /**
     * @description
     * Move a TextDraw
     *
     * @param id - Its id
     * @param x - Where it goes
     */
    const move = (id: string, x: number): void => {
      useDocumentStore.getState().change("Move", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, position: { ...textdraw.position, x } } : textdraw) }));
    };

    it("should be written into the text where it belongs, with the rest as it was typed", () => {
      open();
      move("title", 112);

      expect(text()).toBe(SOURCE.replace("8 4;", "12 4;"));
    });

    it("should give the text back as it was typed when it is undone, and as it was written when it is redone", () => {
      open();
      move("title", 112);
      useDocumentStore.getState().undo();

      expect(text()).toBe(SOURCE);
      expect(useSheetStore.getState().typed?.source).toBe(SOURCE);

      useDocumentStore.getState().redo();

      expect(text()).toBe(SOURCE.replace("8 4;", "12 4;"));
    });

    it("should undo what was typed and what was dragged one after the other, whichever it was", () => {
      open();
      type("Bank", "Shop");
      move("title", 112);
      type("Shop", "Shops", { joins: false });
      useDocumentStore.getState().undo();

      expect(text()).toBe(SOURCE.replace("Bank", "Shop").replace("8 4;", "12 4;"));
      expect(find("title")?.text).toBe("Shop");

      useDocumentStore.getState().undo();
      useDocumentStore.getState().undo();

      expect(text()).toBe(SOURCE);
      expect(find("title")).toMatchObject({ text: "Bank", position: { x: 108 } });
    });

    it("should be written while a drag goes on, a few times a second, and once more as it ends", () => {
      open();

      const { beginGesture, commitGesture, updateGesture } = useDocumentStore.getState();
      const drag = (x: number): void => updateGesture(document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, position: { ...textdraw.position, x } })) }));

      beginGesture("Move");
      drag(110);

      expect(text()).toBe(SOURCE);

      vi.advanceTimersByTime(SHEET_LIVE);

      expect(text()).toContain("position: 10 4;");

      drag(111);
      commitGesture();

      expect(text()).toContain("position: 11 4;");

      useDocumentStore.getState().undo();

      expect(text()).toBe(SOURCE);
    });

    it("should be tried again while a drag goes on when it took too long once, and be left for its end after a few times", () => {
      open();

      const { beginGesture, commitGesture, updateGesture } = useDocumentStore.getState();
      const drag = (x: number): void => updateGesture(document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, position: { ...textdraw.position, x } })) }));

      /**
       * @description
       * Have every look at the clock find the time that was left gone, as on a machine that has other things to do
       *
       * @returns The clock, to be put right again
       */
      const slow = (): { mockRestore: () => void } => {
        let time = performance.now();

        return vi.spyOn(performance, "now").mockImplementation(() => time += 1000);
      };

      beginGesture("Move");
      drag(110);

      const clock = slow();

      vi.advanceTimersByTime(SHEET_LIVE);

      expect(text()).toBe(SOURCE);

      clock.mockRestore();
      vi.advanceTimersByTime(SHEET_LIVE);

      expect(text()).toContain("position: 10 4;");

      drag(111);

      const other = slow();

      vi.advanceTimersByTime(SHEET_LIVE * SHEET_MISSES);
      other.mockRestore();
      vi.advanceTimersByTime(SHEET_LIVE * 2);

      expect(text()).toContain("position: 10 4;");

      commitGesture();

      expect(text()).toContain("position: 11 4;");
    });

    it("should give the text back when a drag is given up", () => {
      open();
      useDocumentStore.getState().beginGesture("Move");
      useDocumentStore.getState().updateGesture(document => createDocument({ ...document, textdraws: [] }));
      vi.advanceTimersByTime(SHEET_LIVE);

      expect(text()).not.toContain("title");

      useDocumentStore.getState().cancelGesture();

      expect(text()).toBe(SOURCE);
    });

    it("should take out a line it wrote once the value is back, and tell when a value no longer follows its name", () => {
      open();

      const set = (fields: object): void => useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "title" ? { ...textdraw, ...fields } : textdraw) }));

      set({ outline: 1 });

      expect(text()).toContain("outline: 1;");

      set({ outline: 0 });

      expect(text()).toBe(SOURCE);

      set({ color: 1 });

      expect(useSheetStore.getState().note).toContain("The color of title");
    });

    it("should go on telling what a drag did to a value as it began, until something else is done", () => {
      const move = (x: number) => (document: IDocument): IDocument => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "title" ? { ...textdraw, position: { ...textdraw.position, x } } : textdraw) });
      const { beginGesture, commitGesture, updateGesture } = useDocumentStore.getState();

      open(SOURCE.replace("8 4;", "(4 + 4) 4;"));
      beginGesture("Move");
      updateGesture(move(110));
      vi.advanceTimersByTime(SHEET_LIVE);

      expect(useSheetStore.getState().note).toContain("The position of title");

      updateGesture(move(111));
      vi.advanceTimersByTime(SHEET_LIVE);
      commitGesture();

      expect(text()).toContain("position: 11 4;");
      expect(useSheetStore.getState().note).toContain("The position of title");

      useDocumentStore.getState().change("Move", move(112));

      expect(useSheetStore.getState().note).toBeNull();
    });

    it("should be written a slice at a time where it is a lot, and at once when somebody needs the text", () => {
      const document = createDocument({ name: "", textdraws: Array.from({ length: 400 }, (_, index) => createTextDraw({ id: `a${index}`, name: `a${index}`, shadow: 1 })) });
      const clock = vi.spyOn(performance, "now");
      let now = 0;

      open(printSheet(document));
      clock.mockImplementation(() => now++);
      useDocumentStore.getState().change("Set", current => ({ ...current, textdraws: current.textdraws.map(textdraw => ({ ...textdraw, shadow: 3 })) }));

      expect(text()).not.toContain("shadow: 3;");

      vi.advanceTimersByTime(10);

      expect(text()).not.toContain("shadow: 3;");

      settleSheet();

      expect(text().match(/shadow: 3;/g)).toHaveLength(400);
      clock.mockRestore();
    });

    it("should go on writing by itself until all of it is written", () => {
      const clock = vi.spyOn(performance, "now");
      let now = 0;

      open();
      clock.mockImplementation(() => now += 100);
      useDocumentStore.getState().change("Set", current => ({ ...current, textdraws: current.textdraws.map(textdraw => ({ ...textdraw, shadow: 3 })) }));

      expect(text()).toBe(SOURCE);

      vi.advanceTimersByTime(10);

      expect(text().match(/shadow: 3;/g)).toHaveLength(2);
      clock.mockRestore();
    });

    it("should be what counts when it changes under something that was typed and not taken yet", () => {
      open();
      type("title {", "title ");
      move("back", 5);

      expect(ids()).toEqual(["back", "title"]);
      expect(useSheetStore.getState().draft).toBeNull();
      expect(find("back")?.position.x).toBe(5);
      expect(text()).toContain("title {");
    });
  });

  describe("the guides, which it says nothing of", () => {
    const guided = (position: number) => (document: IDocument) => withGuides(document, [{ id: "one", axis: EAxis.X, position }]);

    it("should leave it as it was typed, and undo the one and the other in the order they were done in", () => {
      open();

      const before = text();

      useDocumentStore.getState().change("Add guide", guided(320));

      expect(text()).toBe(before);
      expect(useSheetStore.getState().note).toBeNull();

      type("Bank", "Bank of SA");

      expect(getGuides(useDocumentStore.getState().history.present.state)).toHaveLength(1);

      useDocumentStore.getState().undo();

      expect(text()).toBe(before);
      expect(getGuides(useDocumentStore.getState().history.present.state)).toHaveLength(1);

      useDocumentStore.getState().undo();

      expect(text()).toBe(before);
      expect(getGuides(useDocumentStore.getState().history.present.state)).toEqual([]);
    });

    it("should leave what is half typed to be gone on with, and take it as the typing rests", () => {
      open();
      type("title {", "title ");

      expect(useSheetStore.getState().draft).not.toBeNull();

      const half = text();

      useDocumentStore.getState().change("Add guide", guided(320));

      expect(text()).toBe(half);
      expect(useSheetStore.getState().draft).not.toBeNull();

      vi.advanceTimersByTime(SHEET_SETTLE);

      expect(useSheetStore.getState().draft).toBeNull();
      expect(text()).toBe(half);
      expect(ids()).toEqual(["back"]);
      expect(getGuides(useDocumentStore.getState().history.present.state)).toHaveLength(1);
    });
  });

  describe("with the panel closed", () => {
    it("should write nothing until the text is asked for", () => {
      open();
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      useDocumentStore.getState().change("Rename", document => ({ ...document, textdraws: document.textdraws.slice(1) }));

      expect(text()).toBe(SOURCE);

      settleSheet();

      expect(text()).toBe(SOURCE.replace("  back { use-box: true; }\n", ""));
    });

    describe("when it is to be kept", () => {
      let clock: MockInstance<() => number>;
      let isThere: boolean;

      /**
       * @description
       * Close the panel, change every TextDraw, and ask for the text the way keeping the project does. No slice has time for more than a step.
       */
      function ask(): void {
        let now = 0;

        open();
        useSettingsStore.getState().togglePanel(EPanel.SHEET);
        useDocumentStore.getState().change("Set", current => ({ ...current, textdraws: current.textdraws.map(textdraw => ({ ...textdraw, shadow: 3 })) }));
        clock.mockImplementation(() => now += 100);
        void settleSheetSoon().then(() => void (isThere = true));
      }

      beforeEach(() => {
        clock = vi.spyOn(performance, "now");
        isThere = false;
      });

      afterEach(() => clock.mockRestore());

      it("should be brought to the document a slice at a time, and be said to be there once it is", async () => {
        ask();
        await vi.advanceTimersByTimeAsync(0);

        expect(text()).toBe(SOURCE);
        expect(isThere).toBe(false);

        await vi.advanceTimersByTimeAsync(20);

        expect(text().match(/shadow: 3;/g)).toHaveLength(2);
        expect(isThere).toBe(true);
      });

      it("should be there at once for whoever cannot wait, as a window that is left, which ends the waiting too", async () => {
        ask();
        await vi.advanceTimersByTimeAsync(0);
        settleSheet(false);

        expect(text().match(/shadow: 3;/g)).toHaveLength(2);

        await vi.advanceTimersByTimeAsync(0);

        expect(isThere).toBe(true);
      });

      it("should be left alone while a drag goes on, and gone on with once it is over", async () => {
        ask();
        useDocumentStore.getState().beginGesture("Move");
        useDocumentStore.getState().updateGesture(current => ({ ...current, textdraws: current.textdraws.map(textdraw => ({ ...textdraw, outline: 1 })) }));
        await vi.advanceTimersByTimeAsync(1000);

        expect(text()).toBe(SOURCE);
        expect(isThere).toBe(false);

        useDocumentStore.getState().commitGesture();
        await vi.advanceTimersByTimeAsync(20);

        expect(text().match(/outline: 1;/g)).toHaveLength(2);
        expect(isThere).toBe(true);
      });

      it("should not be waited for while it says the document already", async () => {
        open();
        await settleSheetSoon();

        expect(text()).toBe(SOURCE);
      });

      it("should not be waited for once nobody watches it anymore", async () => {
        ask();
        stop();
        await vi.advanceTimersByTimeAsync(0);

        expect(isThere).toBe(true);
      });
    });

    it("should still have what was typed and undone, for a redo to bring back", () => {
      stop = watchSheet();
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      type("@name \"Untitled\";\n", "@name \"Untitled\";\n\n// Mine\na { }\n", { joins: false });
      useDocumentStore.getState().undo();

      expect(useSheetStore.getState().typed).toBeNull();

      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      useDocumentStore.getState().redo();
      useSettingsStore.getState().togglePanel(EPanel.SHEET);

      expect(ids()).toEqual(["a"]);
      expect(text()).toContain("// Mine");
    });

    it("should have taken the first thing that was typed too, though it was half typed", () => {
      useDocumentStore.getState().change("Add", document => createDocument({ name: document.name, textdraws: [createTextDraw({ id: "a", name: "a" })] }));
      stop = watchSheet();
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      type("a {", "a ");
      useSettingsStore.getState().togglePanel(EPanel.SHEET);

      expect(ids()).toEqual([]);
      expect(text()).toContain("a \n}");
    });

    it("should have taken what was typed", () => {
      open();
      type("title {", "title ");
      useSettingsStore.getState().togglePanel(EPanel.SHEET);

      expect(ids()).toEqual(["back"]);
    });
  });

  describe("behind another tab of the panel", () => {
    /**
     * @description
     * Show a tab of the panel
     *
     * @param sheetTab - The tab
     */
    const show = (sheetTab: TSheetTab): void => {
      useSettingsStore.getState().setEditor({ sheetTab });
    };

    it("should not begin until it is shown", () => {
      show(ESheetTab.PAWN);
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      stop = watchSheet();
      useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "a" })] }));

      expect(useSheetStore.getState().said).toBeNull();

      show(ESheetTab.TEXT);

      expect(text()).toBe(printSheet(useDocumentStore.getState().history.present.state));
    });

    it("should be left as it is, and brought to the document once it is shown again", () => {
      open();
      show(ESheetTab.PAWN);
      useDocumentStore.getState().change("Set", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, outline: 3 })) }));

      expect(text()).toBe(SOURCE);

      show(ESheetTab.TEXT);

      expect(text()).toContain("back { use-box: true; outline: 3; }");
      expect(text()).toContain("// inside");
    });

    it("should have taken what was half typed as it went there", () => {
      open();
      type("title {", "title ");

      expect(ids()).toEqual(["back", "title"]);

      show(ESheetTab.PAWN);

      expect(ids()).toEqual(["back"]);
    });

    it("should be let go of with the panel when nothing of it was typed", () => {
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      stop = watchSheet();
      show(ESheetTab.PAWN);

      expect(useSheetStore.getState().said).not.toBeNull();

      useSettingsStore.getState().togglePanel(EPanel.SHEET);

      expect(useSheetStore.getState().said).toBeNull();
    });
  });

  describe("in a document of hundreds of TextDraws", () => {
    const MANY = `$gold: gold;\n${Array.from({ length: SHEET_MANY }, (_, index) => `t${index} { shadow: 1; }\n`).join("")}`;

    it("should have the letters show first, and the canvas go along right after them, as one step", () => {
      open(MANY);

      const before = steps();

      type("t7 { shadow: 1", "t7 { shadow: 12");

      expect(useSheetStore.getState().draft?.source).toContain("t7 { shadow: 12;");
      expect(find("t7")?.shadow).toBe(1);

      type("t7 { shadow: 12", "t7 { shadow: 123");
      vi.advanceTimersByTime(20);

      expect(useSheetStore.getState().draft).toBeNull();
      expect(find("t7")?.shadow).toBe(123);
      expect(steps()).toBe(before + 1);
    });

    it("should take what was typed at once when something asks for it, such as an undo", () => {
      open(MANY);
      type("t7 { shadow: 1", "t7 { shadow: 12");
      settleSheet();

      expect(find("t7")?.shadow).toBe(12);

      vi.advanceTimersByTime(20);
      useDocumentStore.getState().undo();

      expect(text()).toBe(MANY);
    });

    it("should let the document count when it changes in between", () => {
      open(MANY);
      type("t7 { shadow: 1", "t7 { shadow: 12");
      useDocumentStore.getState().change("Move", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "t9" ? { ...textdraw, position: { x: 5, y: 0 } } : textdraw) }));
      vi.advanceTimersByTime(20);

      expect(find("t9")?.position.x).toBe(5);
      expect(text()).toContain("t7 { shadow: 1; }");
      expect(text()).toContain("t9 { shadow: 1; position: 5 0; }");
    });
  });

  it("should make a step of its own of what is typed after the caret went somewhere", () => {
    open();

    const before = steps();

    type("Bank", "Banks");
    type("Banks", "Banksy");

    expect(steps()).toBe(before + 1);

    pickFromSheet(text().indexOf("Banksy"), text().indexOf("Banksy"));
    type("Banksy", "Banksys");

    expect(steps()).toBe(before + 2);
  });

  it("should select the TextDraw of the rule the caret goes to, and leave the selection alone outside of every rule", () => {
    open();
    pickFromSheet(SOURCE.indexOf("back"), SOURCE.indexOf("back"));

    expect(useDocumentStore.getState().selection).toEqual(["back"]);

    pickFromSheet(SOURCE.indexOf("back"), SOURCE.indexOf("Bank"));

    expect(useDocumentStore.getState().selection).toEqual(["back", "title"]);

    pickFromSheet(0, 0);

    expect(useDocumentStore.getState().selection).toEqual(["back", "title"]);
  });

  describe("groups", () => {
    const read = () => useDocumentStore.getState().history.present.state;

    it("should be those of the document as they are typed, and be told apart from what they share", () => {
      open("a { }\n\nb { }\n");
      type("a { }\n\nb { }\n", "@group card {\n  origin: 5 5;\n\n  a { }\n\n  b { }\n}\n");

      expect(read().groups).toEqual([{ id: "card", name: "card", group: null }]);
      expect(read().textdraws.map(({ group, position }) => [group, position.x])).toEqual([["card", 5], ["card", 5]]);
    });

    it("should have a named value and the name of the document that stand between what is grouped go above the group, where they still count", () => {
      open("a { }\n\n$gold: #F2C14E; // the price\n\n@name \"Shop\";\n\nb { color: $gold; }\n");
      useDocumentStore.getState().change("Group", document => groupMembers(document, { groups: [], textdraws: ["a", "b"] }, { id: "card", name: "card" }));

      expect(text()).toBe("$gold: #F2C14E; // the price\n@name \"Shop\";\n\n@group card {\n  a { }\n\n  b { color: $gold; }\n}\n");
      expect(parseSheet(text()).problems).toEqual([]);
    });

    it("should be written around what is grouped on the canvas, and taken out again with an undo", () => {
      open();
      useDocumentStore.getState().change("Group", document => groupMembers(document, { groups: [], textdraws: ["title"] }, { id: "Group 1", name: "Group 1" }));

      expect(text()).toBe(SOURCE.replace(/ {2}title \{[\s\S]*?\n {2}\}\n/, `  @group "Group 1" {
    title {
      text: "Bank";
      position: 8 4;  // inside
      color: $gold;
    }
  }
`));

      useDocumentStore.getState().undo();

      expect(text()).toBe(SOURCE);
      expect(read().groups.map(({ id }) => id)).toEqual(["panel"]);
    });

    it("should be given to a document that was kept before there were any, as no step, and leave the text as it is", () => {
      stop = watchSheet();
      useSheetStore.getState().open(SOURCE);
      useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: parseSheet(SOURCE).document.textdraws.map(textdraw => ({ ...textdraw, group: null })) }));

      expect(read().groups.map(({ id }) => id)).toEqual(["panel"]);
      expect(text()).toBe(SOURCE);
      expect(useSheetStore.getState().note).toBeNull();
      expect(steps()).toBe(0);
    });

    it("should be selected as one from a line of their own, and stay so under another name", () => {
      open();
      pickFromSheet(SOURCE.indexOf("origin"), SOURCE.indexOf("origin"));

      expect(useDocumentStore.getState()).toMatchObject({ selectedGroups: ["panel"], selection: ["back", "title"] });

      type("@group panel", "@group panels", { from: 0, to: 0 });

      expect(useDocumentStore.getState()).toMatchObject({ selectedGroups: ["panels"], selection: ["back", "title"] });
      expect(read().groups).toEqual([{ id: "panels", name: "panels", group: null }]);
    });

    it("should be let go of as one once the caret goes to a rule in it", () => {
      open();
      pickFromSheet(SOURCE.indexOf("panel {"), SOURCE.indexOf("panel {"));
      pickFromSheet(SOURCE.indexOf("back"), SOURCE.indexOf("back"));

      expect(useDocumentStore.getState()).toMatchObject({ selectedGroups: [], selection: ["back"] });
    });
  });

  it("should take what was typed before the window is left, and leave it to wait when only the writing is asked for", () => {
    open();
    type("title {", "title ");
    settleSheet(false);

    expect(ids()).toEqual(["back", "title"]);

    window.dispatchEvent(new Event("pagehide"));

    expect(ids()).toEqual(["back"]);
  });
});
