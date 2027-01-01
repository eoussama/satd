import type { IDocument, INamedColor, IPalette } from "@satd/model";

import type { IToastRecording } from "../../test/toasts.ts";

import { canRedo, canUndo, redoLabel, undoLabel } from "@satd/history";
import { createDocument, createTextDraw, withPaletteColor } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { follow, GILDED, keepPalettes, makePalette, regild, SHOP } from "../../test/palettes.ts";
import { leaveFor } from "../../test/tabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { PALETTES_STORAGE_KEY } from "../consts/storage.const.ts";
import { EAway } from "../enums/away.enum.ts";
import { hasUnkeptChanges, watchProject } from "../project/autosave.helper.ts";
import { readProjectMark } from "../project/mark.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { changeKeeping, findWork } from "../tabs/work.helper.ts";
import { addPalette, changePalette, dragPalette, shareChanges, sharePalette, takePalettes, takePaletteStep, takeSharedPalettes } from "./change.helper.ts";
import { readKeptPalettes, writeKeptPalettes } from "./storage.helper.ts";
import { watchPalettes } from "./watch.helper.ts";



const GOLD = 0xF2C14EFF;
const RED = 0xFF0000FF;

let stop: () => void = () => {};
let toasts: IToastRecording;

/**
 * @description
 * Make the document of a project of the tests, with a gold text and one that is free
 *
 * @param name - The name of the project, which is its id
 * @param palettes - Its palettes
 * @returns The document
 */
function shop(name: string, palettes: ReadonlyArray<IPalette> = [SHOP]): IDocument {
  return createDocument({ name, palettes, textdraws: [createTextDraw({ id: "a", name: "a", ...palettes.length === 0 ? null : GILDED }), createTextDraw({ id: "b", name: "b" })] });
}

/**
 * @description
 * Read the first color of a project that is open, what it follows, and what the next undo is called there
 *
 * @param id - The id of the project
 * @returns The three
 */
function read(id: string): readonly [color: number | undefined, follows: string | undefined, undo: string | null] {
  const { history } = findWork(id)!.document;
  const [textdraw] = history.present.state.textdraws;

  return [textdraw?.color, textdraw?.named?.color?.color, undoLabel(history)];
}

/**
 * @description
 * Read the palettes of a project that is open
 *
 * @param id - The id of the project
 * @returns The palettes
 */
function palettesOf(id: string): ReadonlyArray<IPalette> {
  return findWork(id)!.document.history.present.state.palettes;
}

/**
 * @description
 * Give gold another number
 *
 * @param color - The number
 * @returns Makes the palette
 */
function gild(color: number): (palette: IPalette) => IPalette {
  return palette => withPaletteColor(palette, { id: "gold", name: "gold", color });
}

/**
 * @description
 * Take gold out of a palette
 *
 * @param palette - The palette
 * @returns The palette without it
 */
function dropGold(palette: IPalette): IPalette {
  return { ...palette, colors: palette.colors.filter(({ id }) => id !== "gold") };
}

/**
 * @description
 * Have another window change what the browser keeps, and the browser tell of it
 *
 * @param change - Makes the palettes it keeps then
 */
function elsewhere(change: (palettes: ReadonlyArray<IPalette>) => ReadonlyArray<IPalette>): void {
  writeKeptPalettes(change(readKeptPalettes() ?? []));
  window.dispatchEvent(new StorageEvent("storage", { key: PALETTES_STORAGE_KEY }));
}

/**
 * @description
 * Undo the last step of the project that is on
 */
function undo(): void {
  useDocumentStore.getState().undo();
}

describe("a palette of the browser", () => {
  beforeEach(async () => {
    toasts = recordToasts();
    keepPalettes(SHOP);
    stop = watchPalettes();
    leaveFor(shop("one"));
    leaveFor(shop("two"));
    leaveFor(shop("none", []));
    await goToTab("one");
  });

  afterEach(() => {
    stop();
    toasts.stop();
    vi.unstubAllGlobals();
  });

  it("should be changed as one step, in the browser and in every tab that has it, and be taken back with one undo", () => {
    expect(changePalette("shop", gild(RED))).toBe(true);
    expect(read("one")).toEqual([RED, "gold", "Change gold"]);
    expect(read("two")).toEqual([RED, "gold", "Change gold"]);
    expect(read("none")[2]).toBeNull();
    expect(readKeptPalettes()).toEqual([regild(RED)]);

    undo();

    expect(read("one")).toEqual([GOLD, "gold", null]);
    expect(read("two")).toEqual([GOLD, "gold", null]);
    expect(readKeptPalettes()).toEqual([SHOP]);

    useDocumentStore.getState().redo();

    expect(read("one")).toEqual([RED, "gold", "Change gold"]);
    expect(read("two")).toEqual([RED, "gold", "Change gold"]);
    expect(readKeptPalettes()).toEqual([regild(RED)]);
  });

  it("should be one step in the other tabs for all that follows one another with nothing done between", async () => {
    changePalette("shop", gild(1));
    changePalette("shop", palette => ({ ...palette, name: "Bank" }));
    changePalette("shop", gild(RED));
    await goToTab("two");

    expect(read("two")).toEqual([RED, "gold", "Change gold"]);
    expect(palettesOf("two")[0]?.name).toBe("Bank");

    undo();

    expect(read("two")).toEqual([GOLD, "gold", null]);
  });

  it("should be left as it is by an undo in another tab, which has other colors from then on and is left alone", async () => {
    changePalette("shop", gild(RED));
    await goToTab("two");
    undo();

    expect(read("two")).toEqual([GOLD, "gold", null]);
    expect(read("one")[0]).toBe(RED);
    expect(readKeptPalettes()).toEqual([regild(RED)]);

    await goToTab("one");
    changePalette("shop", gild(3));

    expect(read("two")[0]).toBe(GOLD);

    // It has the browser's again once it is told to, as a step of it alone.
    await goToTab("two");

    expect(takeSharedPalettes()).toBe(true);
    expect(read("two")).toEqual([3, "gold", "Use this browser's colors"]);
    expect(takeSharedPalettes()).toBe(false);

    undo();

    expect(read("two")[0]).toBe(GOLD);
    expect(readKeptPalettes()).toEqual([regild(3)]);
  });

  it("should not be taken back by one tab where another changed it since", async () => {
    changePalette("shop", gild(1));
    await goToTab("two");
    changePalette("shop", gild(2));
    await goToTab("one");

    // What came from the other tab is taken back here alone, and so is what was done here before it.
    undo();

    expect([read("one")[0], read("two")[0], readKeptPalettes()]).toEqual([1, 2, [regild(2)]]);

    undo();

    expect([read("one")[0], read("two")[0], readKeptPalettes()]).toEqual([GOLD, 2, [regild(2)]]);
  });

  it("should be changed from a project that does not use it as well, which has a step for it and nothing that is other", async () => {
    await goToTab("none");

    const { state } = useDocumentStore.getState().history.present;

    useProjectStore.getState().settle(readProjectMark(), null);
    changePalette("shop", palette => ({ ...palette, name: "Bank" }));

    const { history } = useDocumentStore.getState();

    expect(undoLabel(history)).toBe("Rename Los Santos");
    expect(history.present.state).not.toBe(state);
    expect(history.present.state).toEqual(state);
    expect(hasUnkeptChanges()).toBe(false);
    expect(palettesOf("one")[0]?.name).toBe("Bank");

    undo();

    expect(readKeptPalettes()).toEqual([SHOP]);
    expect(palettesOf("one")).toEqual([SHOP]);
    expect(toasts.toasts).toEqual([]);
  });

  it("should say where an undo has nothing to take back, since another tab changed the palette and the project does not use it", async () => {
    await goToTab("none");
    changePalette("shop", gild(1));
    await goToTab("one");
    changePalette("shop", gild(2));
    await goToTab("none");
    undo();

    expect(readKeptPalettes()).toEqual([regild(2)]);
    expect(toasts.toasts.map(({ description }) => description)).toEqual(["Los Santos was changed since in another tab, and stays as it is there."]);
  });

  it("should leave its color behind as one goes, with what followed it free in every tab, until that is undone", () => {
    changePalette("shop", dropGold);

    for (const id of ["one", "two"]) {
      expect(read(id)).toEqual([GOLD, undefined, "Delete gold"]);
      // The palette went with the last thing that followed it.
      expect(palettesOf(id)).toEqual([]);
    }

    undo();

    for (const id of ["one", "two"]) {
      expect(read(id)).toEqual([GOLD, "gold", null]);
      expect(palettesOf(id)).toEqual([SHOP]);
    }
  });

  it("should leave no step behind in another tab as its deletion is undone, though that has another palette behind it", async () => {
    const bank = makePalette("bank", { navy: 5 });

    keepPalettes(bank);
    await goToTab("two");
    useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, named: { color: { palette: "bank", color: "navy" } } } : textdraw) }));

    const { state } = useDocumentStore.getState().history.present;

    await goToTab("one");
    changePalette("shop", () => null);

    expect(palettesOf("two")).toEqual([bank]);

    undo();

    expect(findWork("two")!.document.history.present.state).toBe(state);
    expect(findWork("two")!.document.history.past).toHaveLength(1);
  });

  it("should be followed again after its deletion was undone, though something else was done in the other tab meanwhile", async () => {
    keepPalettes(makePalette("bank", {}));
    changePalette("shop", () => null);
    await goToTab("two");
    useDocumentStore.getState().change("Set text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, text: "x" } : textdraw) }));

    expect(read("two")).toEqual([GOLD, undefined, "Set text"]);

    await goToTab("one");

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Delete Los Santos");

    undo();

    // It is called by what it does there.
    expect(read("two")).toEqual([GOLD, "gold", "Add Los Santos"]);
    expect(palettesOf("two")).toEqual([SHOP]);
    // It stands where it stood.
    expect(readKeptPalettes()?.map(({ id }) => id)).toEqual(["shop", "bank"]);
  });

  it.each([["another tab", () => goToTab("two")], ["another project", () => leaveFor(shop("three"))]])("should be known in every tab where going to %s is what ends the typing of a color", async (_, go) => {
    const field = document.body.appendChild(document.createElement("input"));

    // As a field of a color does, which has what is typed in it only once it is left.
    field.addEventListener("blur", () => changePalette("shop", gild(RED)));
    field.focus();
    await go();
    field.remove();

    expect(read("one")).toEqual([RED, "gold", "Change gold"]);
    expect(read("two")).toEqual([RED, "gold", "Change gold"]);
  });

  it("should not have a color follow again that is another by now", async () => {
    changePalette("shop", () => null);
    await goToTab("two");
    useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, color: 5 })) }));
    await goToTab("one");
    undo();

    expect(read("two")).toEqual([5, undefined, "Change color"]);
    expect(palettesOf("two")).toEqual([]);

    // It is on its own from then on, though somebody gives it the very number of old before the same is done again.
    await goToTab("two");
    useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, color: textdraw.id === "a" ? GOLD : textdraw.color, boxColor: 0x10141FFF, named: { boxColor: follow("ink") } })) }));
    await goToTab("one");
    useDocumentStore.getState().redo();
    undo();

    expect(read("two").slice(0, 2)).toEqual([GOLD, undefined]);
    expect(findWork("two")!.document.history.present.state.textdraws[0]?.named).toEqual({ boxColor: follow("ink") });
  });

  it("should not follow again and again in a tab in which that was undone, which is left alone from then on", async () => {
    changePalette("shop", dropGold);
    await goToTab("two");
    useDocumentStore.getState().change("Set text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, text: "x" })) }));
    await goToTab("one");
    undo();

    expect(read("two").slice(0, 2)).toEqual([GOLD, "gold"]);

    await goToTab("two");
    undo();
    await goToTab("one");
    useDocumentStore.getState().redo();
    undo();

    expect(read("two")).toEqual([GOLD, undefined, "Set text"]);
  });

  it("should not have a color follow again that followed another one meanwhile, once that one goes", async () => {
    const link = (id: string, named: INamedColor): void => useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, named: { color: named } } : textdraw) }));

    keepPalettes(makePalette("bank", { coin: GOLD }));
    changePalette("shop", dropGold);
    await goToTab("two");
    link("a", { palette: "bank", color: "coin" });
    await goToTab("one");
    undo();
    await goToTab("two");
    link("b", follow("ink"));

    expect(read("two").slice(0, 2)).toEqual([GOLD, "coin"]);

    await goToTab("one");
    changePalette("bank", () => null);

    expect(read("two").slice(0, 2)).toEqual([GOLD, undefined]);
  });

  it("should be added with what follows it as one step, under a name that is free, and go with one undo", () => {
    const added = addPalette(makePalette("new", { sky: 7 }, "Los Santos"), {
      label: "Add color",
      update: document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, named: { color: { palette: "new", color: "sky" } } } : textdraw) }),
    });

    expect(added?.name).toBe("Los Santos 2");
    expect(useDocumentStore.getState().history.present.state.textdraws[1]).toMatchObject({ color: 7, named: { color: { palette: "new", color: "sky" } } });
    expect(palettesOf("one")).toEqual([SHOP, added]);
    expect(readKeptPalettes()).toEqual([SHOP, added]);
    expect(read("two")[2]).toBeNull();

    undo();

    expect(palettesOf("one")).toEqual([SHOP]);
    expect(readKeptPalettes()).toEqual([SHOP]);
  });

  it("should have a color added that something follows from the start, whether the project uses the palette or not", async () => {
    const add = (): boolean => changePalette("shop", palette => withPaletteColor(palette, { id: "sky", name: "sky", color: 7 }), {
      update: document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, named: { color: follow("sky") } } : textdraw) }),
    });

    await goToTab("none");

    expect(add()).toBe(true);
    expect(useDocumentStore.getState().history.present.state.textdraws[1]).toMatchObject({ color: 7, named: { color: follow("sky") } });
    expect(palettesOf("none")).toEqual(readKeptPalettes());
    expect(palettesOf("one")).toEqual(readKeptPalettes());

    undo();

    expect(palettesOf("none")).toEqual([]);
    expect(palettesOf("one")).toEqual([SHOP]);
  });

  it("should be one step with what is done under the same key right after, and be undone from where that began", () => {
    changePalette("shop", gild(1), { mergeKey: "gold" });
    changePalette("shop", gild(2), { mergeKey: "gold" });

    expect(useDocumentStore.getState().history.past).toHaveLength(1);

    undo();

    expect(readKeptPalettes()).toEqual([SHOP]);
    expect(read("two")).toEqual([GOLD, "gold", null]);
  });

  it("should be taken back everywhere though the document of the step was put in order since, as by its text", () => {
    changePalette("shop", gild(RED));

    const { amend, history } = useDocumentStore.getState();

    amend({ ...history.present.state });
    undo();

    expect(readKeptPalettes()).toEqual([SHOP]);
    expect(read("two")).toEqual([GOLD, "gold", null]);
  });

  it("should be no step where nothing of it is other, or where there is none of the id", () => {
    expect(changePalette("shop", palette => ({ ...palette }))).toBe(false);
    expect(changePalette("gone", gild(1))).toBe(false);
    expect(takePaletteStep({ palettes: new Map([["shop", SHOP]]) })).toBe(false);
    expect(sharePalette("gone")).toBe(false);
    expect(canUndo(useDocumentStore.getState().history)).toBe(false);
  });

  it("should be changed in the project alone that has other colors or that nobody else has it from, until it is shared", async () => {
    const alone = makePalette("alone", { gold: 4 }, "Los Santos");

    leaveFor({ ...shop("own", [regild(RED), alone]), textdraws: [createTextDraw({ id: "a", name: "a", color: RED, named: { color: follow("gold"), boxColor: { palette: "alone", color: "gold" } }, boxColor: 4 })] });
    changePalette("shop", gild(5));
    changePalette("alone", gild(6));

    expect(palettesOf("own")).toEqual([regild(5), { ...alone, colors: [{ id: "gold", name: "gold", color: 6 }] }]);
    expect(readKeptPalettes()).toEqual([SHOP]);
    expect(read("one")[0]).toBe(GOLD);

    expect(sharePalette("shop")).toBe(true);
    expect(readKeptPalettes()).toEqual([regild(5)]);
    expect(read("one")).toEqual([5, "gold", "Change gold"]);

    expect(sharePalette("alone")).toBe(true);
    expect(readKeptPalettes()?.[1]?.name).toBe("Los Santos 2");
    expect(palettesOf("own")).toEqual(readKeptPalettes());

    undo();
    undo();

    expect(readKeptPalettes()).toEqual([SHOP]);
    expect(read("one")).toEqual([GOLD, "gold", null]);
    expect(palettesOf("own").map(({ name }) => name)).toEqual(["Los Santos", "Los Santos"]);
  });

  it("should come in as text beside those there are, as one step, under a name that is free, unless it is there already", () => {
    const said = (): string | undefined => toasts.toasts.at(-1)?.description;

    takePalettes([SHOP]);

    expect(said()).toBe("This browser has Los Santos already.");
    expect(read("one")[2]).toBeNull();

    takePalettes([SHOP, { ...SHOP, id: "new" }, makePalette("bare", {}, "  "), makePalette("bare2", {}, "")]);

    expect(said()).toBe("Added 3 palettes to this browser.");
    expect(readKeptPalettes()?.map(({ name }) => name)).toEqual(["Los Santos", "Los Santos 2", "Palette 1", "Palette 2"]);

    undo();

    expect(readKeptPalettes()).toEqual([SHOP]);

    changeKeeping("one", { away: EAway.TAKEN });
    takePalettes([makePalette("late", {})]);

    expect(readKeptPalettes()).toEqual([SHOP]);
    expect(said()).toBe("Added 3 palettes to this browser.");
  });

  it("should take what the steps of a project made of it already, and go on as it is where another window changed it meanwhile", () => {
    useDocumentStore.getState().change("Type", document => ({ ...document, palettes: [regild(RED)], textdraws: document.textdraws.map(textdraw => textdraw.id === "a" ? { ...textdraw, color: RED } : textdraw) }));
    shareChanges([{ before: SHOP, after: regild(RED), index: 0 }]);

    expect(readKeptPalettes()).toEqual([regild(RED)]);
    expect(read("one")).toEqual([RED, "gold", "Type"]);
    expect(read("two")).toEqual([RED, "gold", "Change gold"]);

    elsewhere(() => [regild(7)]);
    shareChanges([{ before: regild(RED), after: regild(8), index: 0 }]);

    expect(readKeptPalettes()).toEqual([regild(7)]);
    expect(read("two")[0]).toBe(7);
  });

  it("should be left alone from a project that another window has, and in one", async () => {
    changeKeeping("two", { away: EAway.TAKEN });
    changePalette("shop", gild(RED));

    expect(read("two")[0]).toBe(GOLD);

    changeKeeping("one", { away: EAway.TAKEN });

    expect(changePalette("shop", gild(1))).toBe(false);
    expect(addPalette(makePalette("new", {}))).toBeNull();
    expect(dragPalette("shop", "Change gold")).toBeNull();
    expect(readKeptPalettes()).toEqual([regild(RED)]);
  });

  it("should be the browser's though it keeps nothing, for as long as the window is open", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      },
    });
    changePalette("shop", gild(RED));

    expect(read("two")[0]).toBe(RED);
    expect(usePaletteStore.getState()).toMatchObject({ palettes: [regild(RED)], isKept: false });

    undo();

    expect(read("two")[0]).toBe(GOLD);
    expect(usePaletteStore.getState().palettes).toEqual([SHOP]);
  });

  describe("dragged in a picker", () => {
    it("should change what follows it here with every move, and the rest as it ends, as one step", () => {
      const drag = dragPalette("shop", "Change gold")!;

      drag.move(gild(1));

      expect(useDocumentStore.getState().history.present.state.textdraws[0]?.color).toBe(1);
      expect(read("two")[0]).toBe(GOLD);
      expect(readKeptPalettes()).toEqual([SHOP]);

      drag.move(gild(RED));
      drag.end(true);

      expect(read("one")).toEqual([RED, "gold", "Change gold"]);
      expect(read("two")).toEqual([RED, "gold", "Change gold"]);
      expect(useDocumentStore.getState().history).toMatchObject({ gesture: null });
      expect(useDocumentStore.getState().history.past).toHaveLength(1);

      undo();

      expect(readKeptPalettes()).toEqual([SHOP]);
    });

    it("should leave everything as it was once it is given up, or where it ends where it began", () => {
      const [first, second] = [dragPalette("shop", "Change gold")!, null];

      expect(second).toBeNull();
      first.move(gild(1));
      first.end(false);

      const again = dragPalette("shop", "Change gold")!;

      again.move(gild(1));
      again.move(gild(GOLD));
      again.end(true);

      expect(read("one")).toEqual([GOLD, "gold", null]);
      expect(readKeptPalettes()).toEqual([SHOP]);
    });

    it("should show in the list of the browser from a project that does not use it, with nothing kept before it ends", async () => {
      await goToTab("none");

      const drag = dragPalette("shop", "Change gold")!;

      drag.move(gild(RED));

      expect(usePaletteStore.getState().palettes).toEqual([regild(RED)]);
      expect(readKeptPalettes()).toEqual([SHOP]);

      drag.end(false);

      expect(usePaletteStore.getState().palettes).toEqual([SHOP]);

      const kept = dragPalette("shop", "Change gold")!;

      kept.move(gild(RED));
      kept.end(true);

      expect(readKeptPalettes()).toEqual([regild(RED)]);
      expect(read("one")[0]).toBe(RED);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Change gold");
    });

    it("should be given up by an undo in the middle of it, with nothing of it to be done again", () => {
      const drag = dragPalette("shop", "Change gold")!;

      drag.move(gild(1));
      undo();
      drag.move(gild(RED));
      drag.end(true);

      expect(read("one")).toEqual([GOLD, "gold", null]);
      expect(canRedo(useDocumentStore.getState().history)).toBe(false);
      expect(readKeptPalettes()).toEqual([SHOP]);
    });

    it("should be kept as the window is hidden or left in the middle of it, by the browser as by the projects that have the palette", async () => {
      await PALETTES_PART.load();

      const stopKeeping = watchProject();
      const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");

      for (const [color, leave] of [[1, () => document.dispatchEvent(new Event("visibilitychange"))], [RED, () => window.dispatchEvent(new Event("pagehide"))]] as const) {
        const drag = dragPalette("shop", "Change gold")!;

        drag.move(gild(color));
        leave();

        expect(readKeptPalettes()).toEqual([regild(color)]);
        expect(read("one")).toEqual([color, "gold", "Change gold"]);
        expect(read("two")[0]).toBe(color);

        // What the pointer does after that is nothing of it.
        drag.move(gild(5));
        drag.end(false);

        expect(read("one")[0]).toBe(color);
      }

      visibility.mockRestore();
      stopKeeping();
    });

    it("should be as another window made it meanwhile once it is given up", async () => {
      for (const id of ["one", "none"]) {
        await goToTab(id);

        const drag = dragPalette("shop", "Change gold")!;

        drag.move(gild(1));
        writeKeptPalettes([regild(id === "one" ? RED : 5)]);
        drag.end(false);

        expect(usePaletteStore.getState().palettes).toEqual(readKeptPalettes());
        expect(read("one")[0]).toBe(id === "one" ? RED : 5);
      }
    });

    it("should be made of the palette as another window left it meanwhile, with what both did in it", () => {
      const drag = dragPalette("shop", "Change gold")!;

      drag.move(gild(RED));
      elsewhere(palettes => palettes.map(palette => withPaletteColor(palette, { id: "ink", name: "ink", color: 1 })));

      // Nothing comes in under the hand.
      expect(useDocumentStore.getState().history.gesture).not.toBeNull();
      expect(useDocumentStore.getState().history.present.state.palettes[0]?.colors[1]?.color).not.toBe(1);

      drag.end(true);

      const both = withPaletteColor(regild(RED), { id: "ink", name: "ink", color: 1 });

      expect(readKeptPalettes()).toEqual([both]);
      expect(palettesOf("one")).toEqual([both]);
      expect(palettesOf("two")).toEqual([both]);
    });
  });

  describe("dragged in a picker as the project is left", () => {
    it.each(["one", "none"])("should be kept as one step of the project it began in, with nothing done in the one that is gone to: %s", async (began) => {
      await goToTab(began);

      const drag = dragPalette("shop", "Change gold")!;

      drag.move(gild(1));
      drag.move(gild(RED));
      await goToTab("two");

      // The hand lets go of it only now.
      drag.move(gild(3));
      drag.end(true);

      expect(read("two")).toEqual([RED, "gold", "Change gold"]);
      expect(read("one")).toEqual([RED, "gold", "Change gold"]);
      expect(findWork("two")!.document.history.past).toHaveLength(1);
      expect(findWork(began)!.document.history.past).toHaveLength(1);
      expect(usePaletteStore.getState().palettes).toEqual([regild(RED)]);
      expect(readKeptPalettes()).toEqual([regild(RED)]);

      await goToTab(began);
      undo();

      expect(readKeptPalettes()).toEqual([SHOP]);
      expect([read("one"), read("two")]).toEqual([[GOLD, "gold", null], [GOLD, "gold", null]]);
      expect(undoLabel(useDocumentStore.getState().history)).toBeNull();
    });
  });

  describe("changed in another window", () => {
    it("should come to every project of this one that has it, as a step that is taken back in it alone", () => {
      elsewhere(() => [regild(RED)]);

      expect(read("one")).toEqual([RED, "gold", "Change gold"]);
      expect(read("two")).toEqual([RED, "gold", "Change gold"]);

      undo();

      expect(read("one")).toEqual([GOLD, "gold", null]);
      expect(read("two")[0]).toBe(RED);
      expect(readKeptPalettes()).toEqual([regild(RED)]);
    });

    it("should wait for what is dragged on the canvas, and come in once that is over", async () => {
      const { beginGesture, commitGesture, updateGesture } = useDocumentStore.getState();

      beginGesture("Move");
      updateGesture(document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, position: { x: 5, y: 5 } })) }));
      elsewhere(() => [regild(1)]);
      elsewhere(() => [regild(RED)]);

      expect(read("one")[0]).toBe(GOLD);
      expect(usePaletteStore.getState().palettes).toEqual([regild(RED)]);

      commitGesture();
      await Promise.resolve();

      expect(read("one")).toEqual([RED, "gold", "Change gold"]);
      expect(useDocumentStore.getState().history.past).toHaveLength(2);
      expect(read("two")[0]).toBe(RED);
    });

    it("should be heard of before anything is done to one here, though the browser has not told of it yet", () => {
      writeKeptPalettes([withPaletteColor(SHOP, { id: "ink", name: "ink", color: 1 })]);
      changePalette("shop", gild(RED));

      expect(palettesOf("one")).toEqual([withPaletteColor(regild(RED), { id: "ink", name: "ink", color: 1 })]);
      expect(palettesOf("two")).toEqual(readKeptPalettes());

      undo();

      expect(readKeptPalettes()).toEqual([withPaletteColor(SHOP, { id: "ink", name: "ink", color: 1 })]);
    });

    it("should be looked at as the user comes back, and be no other where the storage was cleared", () => {
      writeKeptPalettes([regild(RED)]);
      window.dispatchEvent(new Event("focus"));

      expect(read("one")[0]).toBe(RED);

      localStorage.clear();
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
      window.dispatchEvent(new Event("focus"));

      expect(read("one")).toEqual([RED, "gold", "Change gold"]);
      expect(usePaletteStore.getState().palettes).toEqual([regild(RED)]);
    });
  });

  it("should not go with an undo of another project that begins with the very document of one that is left", async () => {
    const { state } = useDocumentStore.getState().history.present;

    changePalette("shop", gild(RED));
    leaveFor({ ...state, name: "one more" });
    await goToTab("one");

    expect(readKeptPalettes()).toEqual([regild(RED)]);
    expect(redoLabel(useDocumentStore.getState().history)).toBeNull();
    expect(canRedo(useDocumentStore.getState().history)).toBe(false);
  });
});
