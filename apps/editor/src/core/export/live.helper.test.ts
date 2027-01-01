import type { ITextDraw } from "@satd/model";

import { createDocument, createTextDraw, groupMembers, renameGroup } from "@satd/model";
import { EPawnArgument, EPawnTarget, EVariableShape, exportPawn } from "@satd/pawn";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useScriptStore } from "../../state/script.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { nest } from "../../test/groups.ts";
import { GILDED, keepPalettes, regild, SHOP } from "../../test/palettes.ts";
import { editCopies, knowPrefabs } from "../../test/prefabs.ts";
import { giveCopy, makeCard } from "../../test/settings.ts";
import { leaveFor } from "../../test/tabs.ts";
import { LONG_SCRIPT, WRITING_DELAY, WRITING_MISSES } from "../consts/export.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { EReach } from "../enums/reach.enum.ts";
import { changePalette } from "../palette/change.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { holdScript, readScript } from "./live.helper.ts";



/**
 * @description
 * How long a frame is, in milliseconds
 */
const FRAME = 17;

let releases: Array<() => void> = [];

/**
 * @description
 * Show the code, for the length of a test
 *
 * @returns Shows it no more
 */
function hold(): () => void {
  const release = holdScript();

  releases.push(release);

  return release;
}

/**
 * @description
 * Read the TextDraws of the document as it is now
 *
 * @returns The TextDraws
 */
function textdraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}

/**
 * @description
 * Read the code that shows
 *
 * @returns The code, or null while none does
 */
function shown(): string | null {
  return useScriptStore.getState().script?.code ?? null;
}

/**
 * @description
 * Give the document some TextDraws
 *
 * @param count - How many
 */
function fill(count: number): void {
  useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: Array.from({ length: count }, (_, index) => createTextDraw({ id: `t${index}`, name: `t${index}` })) }));
}

/**
 * @description
 * Move every TextDraw in the drag that goes on
 *
 * @param x - Where to, across the canvas
 */
function drag(x: number): void {
  useDocumentStore.getState().updateGesture(document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, position: { ...textdraw.position, x } })) }));
}

/**
 * @description
 * Have everything take longer than the canvas may wait, as in a long script or on a slow machine
 *
 * @returns Has things take no time again
 */
function slowDown(): () => void {
  let time = performance.now();
  const clock = vi.spyOn(performance, "now").mockImplementation(() => time += 40);

  return () => clock.mockRestore();
}

describe("the code that follows the document", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fill(3);
  });

  afterEach(() => {
    releases.forEach(release => release());
    releases = [];
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("should be there at once where it is shown, and be written nowhere else", () => {
    expect(shown()).toBeNull();

    hold();

    expect(shown()).toBe(exportPawn(textdraws()).code);
  });

  it("should be written for as long as anybody shows it, and no longer", () => {
    const [first, second] = [hold(), hold()];

    first();
    first();
    fill(4);
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(exportPawn(textdraws()).code);

    fill(5);
    second();
    vi.advanceTimersByTime(WRITING_DELAY);

    expect(shown()).toBeNull();
  });

  it("should follow a drag with every frame, and be what it was when the drag is given up", () => {
    hold();

    const before = shown();

    useDocumentStore.getState().beginGesture("Move");
    drag(12);
    drag(14);
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toContain("t2 = TextDrawCreate(14.0, 0.0,");

    useDocumentStore.getState().cancelGesture();
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(before);
  });

  it("should follow an undo, an option and another project", () => {
    hold();
    fill(4);
    useDocumentStore.getState().undo();
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(exportPawn(textdraws()).code);

    useExportStore.getState().setPawn({ target: EPawnTarget.SAMP, functions: true });
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(exportPawn(textdraws(), { target: EPawnTarget.SAMP, functions: true }).code);

    useProjectStore.getState().open("other");
    useDocumentStore.getState().open(createDocument({ name: "Other", textdraws: [createTextDraw({ id: "a", name: "a" })] }));
    useExportStore.getState().open(null);
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(exportPawn(textdraws()).code);
    expect(useScriptStore.getState().script?.project).toBe("other");
  });

  it("should follow what is remembered of imported code, and be told which project it is of, though the TextDraws stay the same", () => {
    hold();
    useExportStore.getState().remember({ t0: { setters: [], arguments: { [EPawnArgument.X]: { source: "HUD_X", value: 0 } } } });
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toContain("t0 = TextDrawCreate(HUD_X, 0.0,");

    useProjectStore.getState().open("copy");
    useDocumentStore.getState().open({ ...useDocumentStore.getState().history.present.state });
    vi.advanceTimersByTime(FRAME);

    expect(useScriptStore.getState().script?.project).toBe("copy");
  });

  it("should follow what is grouped, and what a group is called", () => {
    hold();
    useDocumentStore.getState().change("Group", document => groupMembers(document, { groups: [], textdraws: ["t1", "t2"] }, { id: "arrows", name: "Arrows" }));
    vi.advanceTimersByTime(WRITING_DELAY);

    expect(shown()).toContain("// Arrows\nt1 = ");

    useDocumentStore.getState().change("Rename", document => renameGroup(document, "arrows", { id: "arrows", name: "Hands" }));
    vi.advanceTimersByTime(WRITING_DELAY);

    expect(shown()).toContain("// Hands\nt1 = ");
  });

  it("should say of a bar in a copy of a prefab what a script needs to move it, as of any other, with what the copy was given", () => {
    knowPrefabs(makeCard());
    editCopies(nest("other"), makeCard(), 0);
    hold();
    expect(shown()).toContain("// bar, 80% full. bar_fill is 72.667 wide when it is full");

    giveCopy("Card", "stock", 20);
    vi.advanceTimersByTime(FRAME);
    expect(shown()).toContain("// bar, 20% full. bar_fill is 72.667 wide when it is full");
    expect(useDocumentStore.getState().history.present.state.groups.some(({ piece }) => piece !== undefined)).toBe(false);
  });

  it("should say it once the prefab of a copy is known, which it is a moment after a project was opened, and no more once that is gone", () => {
    const said = "// bar, 80% full. bar_fill is 72.667 wide when it is full";

    usePrefabStore.setState({ prefabs: [] });
    editCopies(nest("other"), makeCard(), 0);
    hold();
    expect(shown()).not.toContain(said);

    knowPrefabs(makeCard());
    vi.advanceTimersByTime(FRAME);
    expect(shown()).toContain(said);

    usePrefabStore.getState().forget("card");
    expect(readScript().code).not.toContain(said);
  });

  it("should say it of a bar in a copy that is in a prefab as well, in the copies of that", () => {
    const inside = editCopies(nest("other"), makeCard(), 0);
    const shelf = { ...makeCard(), id: "shelf", document: { ...inside, name: "Shelf" } };

    knowPrefabs(makeCard(), shelf);
    editCopies(nest("more"), shelf, 0);
    hold();

    expect(shown()).toContain("// bar, 80% full. bar_fill is 72.667 wide when it is full");
  });

  it("should follow what the colors of palettes are called, and what they come to, where they are written by their names", () => {
    keepPalettes(SHOP);
    useDocumentStore.getState().open(createDocument({ name: "Shop", palettes: [SHOP], textdraws: [createTextDraw({ id: "a", name: "a", ...GILDED })] }));
    useExportStore.getState().setPawn({ paletteColors: EPaletteColors.NAMES });
    hold();

    expect(shown()).toContain("// Los Santos\n#define TD_COLOR_GOLD 0xF2C14EFF\n\nnew Text:a;");

    changePalette("shop", palette => ({ ...palette, name: "Bank", colors: palette.colors.map(color => color.id === "gold" ? { ...color, name: "amber" } : color) }));
    vi.advanceTimersByTime(FRAME * 2);

    expect(shown()).toContain("// Bank\n#define TD_COLOR_AMBER 0xF2C14EFF\n");

    changePalette("shop", () => regild(5));
    vi.advanceTimersByTime(FRAME * 2);

    expect(shown()).toContain("#define TD_COLOR_GOLD 0x00000005\n");

    useExportStore.getState().setPawn({ paletteColors: EPaletteColors.VALUES });
    vi.advanceTimersByTime(FRAME * 2);

    expect(shown()).not.toContain("#define");
    expect(shown()).toContain("TextDrawColour(a, 0x00000005);");
  });

  it("should not be written again for what changes nothing of it, such as a name of the document or what is selected", () => {
    hold();

    const { script } = useScriptStore.getState();

    useDocumentStore.getState().change("Rename", document => ({ ...document, name: "Bank" }));
    useDocumentStore.getState().select(["t1"]);
    useExportStore.getState().setPicture({ scale: 2 });
    vi.advanceTimersByTime(WRITING_DELAY);

    expect(useScriptStore.getState().script).toBe(script);
  });

  it("should be of what is selected alone when that is asked for, and of all while nothing is", () => {
    hold();
    useScriptStore.getState().setReach(EReach.SELECTED);
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(exportPawn(textdraws()).code);
    expect(useScriptStore.getState().script?.picked).toBeNull();

    useDocumentStore.getState().select(["t2", "t0"]);
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(exportPawn([textdraws()[0]!, textdraws()[2]!]).code);
    expect(useScriptStore.getState().script?.picked).toEqual(["t2", "t0"]);
  });

  it("should name what is selected among all of the document under the names of a script, also when something else is added", () => {
    const home = { handle: "td[0]", player: null, setter: null, players: [], declaration: "new Text:td[9]", turn: 0, isCopy: false, array: { place: 0, size: 9, taken: [] } };

    useExportStore.getState().remember({ t0: { setters: [], arguments: {}, home } });
    useExportStore.getState().setPawn({ variables: EVariableShape.SCRIPT });
    useDocumentStore.getState().select(["t2"]);
    useScriptStore.getState().setReach(EReach.SELECTED);
    hold();

    expect(shown()).toContain("td[2] = TextDrawCreate(");

    useDocumentStore.getState().change("Add", document => ({ ...document, textdraws: [...document.textdraws.slice(0, 1), createTextDraw({ id: "new", name: "new1" }), ...document.textdraws.slice(1)] }));
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toContain("td[3] = TextDrawCreate(");
  });

  it("should be of all again right after one that was selected, however many there are", () => {
    fill(LONG_SCRIPT);
    useDocumentStore.getState().select(["t0"]);
    useScriptStore.getState().setReach(EReach.SELECTED);

    // One takes as long as hundreds may, where most of the time is not taken by it.
    const clock = vi.spyOn(performance, "now");

    clock.mockReturnValueOnce(0).mockReturnValueOnce(4);
    hold();
    clock.mockReturnValue(4 + FRAME * 3);
    useScriptStore.getState().setReach(EReach.ALL);
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(exportPawn(textdraws()).code);
  });

  it("should wait for a drag that goes on selecting to end, and then be of what it selected", () => {
    hold();
    useScriptStore.getState().setReach(EReach.SELECTED);
    useDocumentStore.getState().select(["t0"]);
    vi.advanceTimersByTime(FRAME);
    useToolStore.getState().hold(useDocumentStore.getState());
    useDocumentStore.getState().select(["t0", "t1"]);
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(exportPawn(textdraws().slice(0, 1)).code);

    useToolStore.getState().hold(null);
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toBe(exportPawn(textdraws().slice(0, 2)).code);
  });

  it("should list what could not be written under what the TextDraw is called", () => {
    useDocumentStore.getState().change("Rename", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "my td" })] }));
    hold();

    expect(useScriptStore.getState().notes).toMatchObject([{ id: "a", name: "my td", message: expect.stringContaining("exported as my_td") }]);
  });

  describe("that takes a while to write", () => {
    it("should wait for the drag to end, and say that it is behind until then", () => {
      fill(LONG_SCRIPT + 1);

      const restore = slowDown();

      hold();
      restore();

      const before = shown();

      useDocumentStore.getState().beginGesture("Move");
      drag(12);
      vi.advanceTimersByTime(WRITING_DELAY * 4);

      expect(shown()).toBe(before);
      expect(useScriptStore.getState().isBehind).toBe(true);

      useDocumentStore.getState().commitGesture();

      expect(shown()).toBe(before);

      vi.advanceTimersByTime(WRITING_DELAY);

      expect(shown()).toBe(exportPawn(textdraws()).code);
      expect(useScriptStore.getState().isBehind).toBe(false);
    });

    it("should be behind no more once the drag is given up, with nothing to write", () => {
      fill(LONG_SCRIPT + 1);

      const restore = slowDown();

      hold();
      restore();

      const { script } = useScriptStore.getState();

      useDocumentStore.getState().beginGesture("Move");
      drag(12);
      useDocumentStore.getState().cancelGesture();

      expect(useScriptStore.getState().isBehind).toBe(false);

      vi.advanceTimersByTime(WRITING_DELAY);

      expect(useScriptStore.getState().script).toBe(script);
    });

    it("should be written once nothing is typed for a moment, and be live again once it turns out to be quick", () => {
      fill(LONG_SCRIPT + 1);

      const restore = slowDown();

      hold();
      restore();
      useExportStore.getState().setPawn({ functions: true });
      vi.advanceTimersByTime(WRITING_DELAY - 1);
      useExportStore.getState().setPawn({ functionName: "Hud" });
      vi.advanceTimersByTime(WRITING_DELAY - 1);

      expect(shown()).toBe(exportPawn(textdraws()).code);

      vi.advanceTimersByTime(1);

      expect(shown()).toContain("CreateGlobalHud()");

      useExportStore.getState().setPawn({ functionName: "Menu" });
      vi.advanceTimersByTime(FRAME);

      expect(shown()).toContain("CreateGlobalMenu()");
    });

    it("should stay live in a short script the first times it is slow, and wait for the drag to rest when it goes on being so", () => {
      const restore = slowDown();

      hold();
      useDocumentStore.getState().beginGesture("Move");

      for (let count = 1; count < WRITING_MISSES; count++) {
        drag(count);
        vi.advanceTimersByTime(FRAME * 12);

        expect(shown()).toContain(`TextDrawCreate(${count}.0, 0.0,`);
      }

      for (let count = 100; count < 110; count++) {
        drag(count);
        vi.advanceTimersByTime(WRITING_DELAY - 1);

        expect(shown()).not.toContain(`TextDrawCreate(${count}.0, 0.0,`);
        expect(useScriptStore.getState().isBehind).toBe(true);
      }

      vi.advanceTimersByTime(1);
      restore();

      expect(shown()).toContain("TextDrawCreate(109.0, 0.0,");
      expect(useScriptStore.getState().isBehind).toBe(false);
    });

    it("should go along with the drag of a short script again once the computer was slow for a moment only", () => {
      const restore = slowDown();

      hold();
      useDocumentStore.getState().beginGesture("Move");

      for (let count = 1; count <= WRITING_MISSES; count++) {
        drag(count);
        vi.advanceTimersByTime(FRAME * 12);
      }

      restore();
      drag(100);
      vi.advanceTimersByTime(FRAME);

      expect(useScriptStore.getState().isBehind).toBe(true);

      vi.advanceTimersByTime(WRITING_DELAY);

      expect(shown()).toContain("TextDrawCreate(100.0, 0.0,");

      drag(101);
      vi.advanceTimersByTime(FRAME);

      expect(shown()).toContain("TextDrawCreate(101.0, 0.0,");
    });
  });

  describe("that is copied or downloaded", () => {
    it("should be the code as everything is now, though it shows nowhere", () => {
      expect(readScript().code).toBe(exportPawn(textdraws()).code);
      expect(shown()).toBeNull();
    });

    it("should bring the code that shows up to date with it", () => {
      hold();
      useExportStore.getState().setPawn({ target: EPawnTarget.SAMP });

      const { code } = readScript();

      expect(code).toBe(exportPawn(textdraws(), { target: EPawnTarget.SAMP }).code);
      expect(shown()).toBe(code);
      expect(readScript()).toBe(useScriptStore.getState().script);
    });
  });

  it("should be that of a project at once as it is gone back to, and never that of another for longer than a frame", () => {
    leaveFor(createDocument({ name: "one", textdraws: [createTextDraw({ id: "a", name: "Clock" })] }));
    hold();

    const { script } = useScriptStore.getState();

    leaveFor(createDocument({ name: "two", textdraws: [createTextDraw({ id: "a", name: "Bank" })] }));
    vi.advanceTimersByTime(FRAME);

    expect(shown()).toContain("Bank");
    expect(shown()).not.toContain("Clock");

    void goToTab("one");

    expect(useScriptStore.getState().script).toBe(script);

    vi.advanceTimersByTime(FRAME * 3);

    expect(useScriptStore.getState().script).toBe(script);
  });
});
