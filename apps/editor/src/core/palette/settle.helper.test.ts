import type { IDocument, IPalette, ITextDraw } from "@satd/model";

import { canUndo } from "@satd/history";
import { createDocument, createTextDraw, dropLooseColors, moveTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { follow, GILDED, keepPalettes, makePalette, regild, SHOP } from "../../test/palettes.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { duplicateTextDraws, insertTextDraws, removeTextDraws } from "../document/document.helper.ts";
import { changeSelection } from "../properties/edit.helper.ts";
import { markWritten, settleAside } from "./settle.helper.ts";



const GOLD = 0xF2C14EFF;
const START = createDocument({ name: "Shop", palettes: [SHOP], textdraws: [createTextDraw({ id: "a", name: "a", ...GILDED }), createTextDraw({ id: "b", name: "b" })] });

/**
 * @description
 * Read the document of the store
 *
 * @returns The document
 */
function present(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Find a TextDraw of the document
 *
 * @param id - Its id
 * @returns The TextDraw
 */
function find(id: string): ITextDraw {
  return present().textdraws.find(textdraw => textdraw.id === id)!;
}

/**
 * @description
 * Give a TextDraw of a document other values
 *
 * @param id - Its id
 * @param change - The values
 * @returns Makes the document
 */
function edit(id: string, change: Partial<ITextDraw>): (document: IDocument) => IDocument {
  return document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, ...change } : textdraw) });
}

/**
 * @description
 * Change the document as one step
 *
 * @param updater - Makes the changed document
 */
function change(updater: (document: IDocument) => IDocument): void {
  useDocumentStore.getState().change("Change", updater);
}

describe("a document whose colors follow a palette", () => {
  beforeEach(() => {
    keepPalettes(SHOP);
    useDocumentStore.getState().open(START);
  });

  it("should have a color be free once whoever knows nothing of palettes gives it a number, and follow again as that is undone", () => {
    useDocumentStore.getState().select(["a"]);
    changeSelection("Change color", textdraw => ({ ...textdraw, color: 0x112233FF }));

    expect(find("a")).toMatchObject({ color: 0x112233FF });
    expect(find("a")).not.toHaveProperty("named");

    useDocumentStore.getState().undo();

    expect(present()).toBe(START);

    useDocumentStore.getState().redo();

    expect(find("a")).not.toHaveProperty("named");
  });

  it("should count with every move of a gesture from where that began", () => {
    const { beginGesture, commitGesture, updateGesture } = useDocumentStore.getState();

    beginGesture("Change color");
    updateGesture(edit("a", { color: 0x112233FF }));

    expect(find("a")).not.toHaveProperty("named");

    updateGesture(edit("a", { color: 0xF2C14E80 }));
    commitGesture();

    expect(find("a").named).toEqual({ color: follow("gold", 0x80) });
  });

  it("should bring in a palette of the browser with the first thing that follows it, and have the number of it", () => {
    keepPalettes(makePalette("bank", { navy: 0x1B2B5EFF }));
    change(edit("b", { named: { boxColor: { palette: "bank", color: "navy" } } }));

    expect(find("b").boxColor).toBe(0x1B2B5EFF);
    expect(present().palettes.map(({ id }) => id)).toEqual(["shop", "bank"]);

    useDocumentStore.getState().undo();

    expect(present().palettes).toEqual([SHOP]);
  });

  it("should leave a color free that is said to follow what is nowhere", () => {
    change(edit("b", { color: 5, named: { color: { palette: "gone", color: "gold" } } }));

    expect(find("b")).toMatchObject({ color: 5 });
    expect(find("b")).not.toHaveProperty("named");
  });

  it("should let go of a palette with the last thing that follows it, however that goes", () => {
    for (const updater of [edit("a", { color: 1 }), edit("a", { named: undefined }), (document: IDocument) => removeTextDraws(document, ["a"])]) {
      useDocumentStore.getState().open(START);
      change(updater);

      expect(present().palettes).toEqual([]);

      useDocumentStore.getState().undo();

      expect(present().palettes).toEqual([SHOP]);
    }
  });

  it("should keep one that something else follows, that nothing followed before, or that the browser does not have", () => {
    const [unused, alone] = [makePalette("unused", {}), makePalette("alone", { sky: 3 })];

    keepPalettes(unused);
    useDocumentStore.getState().open({ ...START, palettes: [SHOP, unused, alone] });
    change(edit("b", { named: { color: { palette: "alone", color: "sky" }, boxColor: follow("gold") } }));
    change(edit("a", { color: 1 }));

    expect(present().palettes.map(({ id }) => id)).toEqual(["shop", "unused", "alone"]);

    change(edit("b", { color: 1, boxColor: 1 }));

    expect(present().palettes.map(({ id }) => id)).toEqual(["unused", "alone"]);
  });

  it("should not bring one in for something that follows a color it does not have", () => {
    const [content, given] = [createTextDraw({ id: "x", name: "x", color: 9, named: { color: follow("silver") } }), makePalette("shop", { silver: 9 })];

    useDocumentStore.getState().open(createDocument({ name: "Bank" }));
    change(document => insertTextDraws(document, [content], [], null, [given])[0]);

    // The palette of the browser goes before the one it came with, and has no silver.
    expect(find("x")).toMatchObject({ color: 9 });
    expect(find("x")).not.toHaveProperty("named");
    expect(present().palettes).toEqual([]);
  });

  it("should let go of none in a document that is made of its text, where it is written down", () => {
    const next = edit("a", { color: 1 })(START);

    markWritten(next);
    change(() => next);

    expect(find("a")).not.toHaveProperty("named");
    expect(present().palettes).toEqual([SHOP]);
  });

  it("should go on following in what is duplicated, and cost no step where nothing changes", () => {
    change(document => duplicateTextDraws(document, ["a"]).document);

    expect(present().textdraws.filter(({ named }) => named !== undefined)).toHaveLength(2);

    useDocumentStore.getState().open(START);
    change(document => document);

    expect(canUndo(useDocumentStore.getState().history)).toBe(false);
  });

  it("should have what comes in follow the palette that is there, else that of the browser, else the one it comes with", () => {
    const [given, alone] = [regild(9), makePalette("alone", { sky: 3 })];
    const content: ReadonlyArray<ITextDraw> = [createTextDraw({ id: "x", name: "x", color: 9, named: { color: follow("gold") } }), createTextDraw({ id: "y", name: "y", color: 3, named: { color: { palette: "alone", color: "sky" } } })];
    const read = (into: IDocument, palettes: ReadonlyArray<IPalette>) => {
      const [document, ids] = insertTextDraws(into, content, [], null, palettes);

      expect(dropLooseColors(document)).toBe(document);

      return [document.textdraws.filter(({ id }) => ids.includes(id)).map(({ color, named }) => [color, named?.color?.color]), document.palettes.map(({ id }) => id)];
    };
    const empty = createDocument({ name: "Bank" });

    expect(read({ ...empty, palettes: [regild(7)] }, [given, alone])).toEqual([[[7, "gold"], [3, "sky"]], ["shop", "alone"]]);
    expect(read(empty, [given, alone])).toEqual([[[GOLD, "gold"], [3, "sky"]], ["shop", "alone"]]);
    expect(read(empty, [])).toEqual([[[GOLD, "gold"], [3, undefined]], ["shop"]]);

    usePaletteStore.getState().put("shop", null);

    expect(read(empty, [given, alone])).toEqual([[[9, "gold"], [3, "sky"]], ["shop", "alone"]]);
  });

  it("should note no color on a copy of a prefab as changed by hand that is only free since its palette is gone, but one that was let go of", () => {
    const prefab = makePrefab();
    const gilded = { ...prefab, document: { ...prefab.document, palettes: [SHOP], textdraws: prefab.document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, ...GILDED } : textdraw) } };

    knowPrefabs(gilded);
    editCopies(createDocument({ name: "Shop" }), gilded, 0);

    const { state } = useDocumentStore.getState().history.present;

    expect(find("label").named).toEqual(GILDED.named);

    change(document => ({ ...document, palettes: [] }));

    expect(find("label")).not.toHaveProperty("named");
    expect(find("label")).not.toHaveProperty("own");

    // The palette goes with it here too, as nothing else follows it.
    useDocumentStore.getState().open(state);
    change(edit("label", { named: undefined }));

    expect(present().palettes).toEqual([]);
    expect(find("label").own).toEqual(["color"]);

    // So is one that was given a number, and one with an alpha of its own, though neither says anything of what it follows.
    for (const color of [0x112233FF, 0xF2C14E80]) {
      useDocumentStore.getState().open(state);
      change(edit("label", { color }));

      expect(find("label").own).toEqual(["color"]);
    }

    // What gold comes to is nobody's own.
    useDocumentStore.getState().open(state);
    change(document => ({ ...document, palettes: [regild(1)] }));

    expect(find("label")).toMatchObject({ color: 1 });
    expect(find("label")).not.toHaveProperty("own");
  });

  it("should be brought together where no store holds it as well", () => {
    const moved = { ...START, textdraws: START.textdraws.map(textdraw => moveTextDraw(textdraw, { x: 1, y: 0 })) };

    expect(settleAside(START, moved)).toBe(moved);
    expect(settleAside(START, edit("a", { color: 1 })(START)).palettes).toEqual([]);
    expect(settleAside(START, { ...START, palettes: [regild(1)] }).textdraws[0]?.color).toBe(1);
  });
});
