import type { IDocument } from "@satd/model";
import type { IKnownPrefab } from "../types/prefab.type.ts";

import { printSheet } from "@satd/dsl";
import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw, dropLooseColors, withPaletteColor } from "@satd/model";
import { createCopyContent } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { follow, GILDED, keepPalettes, makePalette, regild, SHOP } from "../../test/palettes.ts";
import { makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { leaveFor, openTabs } from "../../test/tabs.ts";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { listNewer } from "../prefab/follow.helper.ts";
import { readPrefabs } from "../prefab/known.helper.ts";
import { toPrefabProject, watchLibrary } from "../prefab/library.helper.ts";
import { changePrefab } from "../prefab/manage.helper.ts";
import { keepProjects, watchProject } from "../project/autosave.helper.ts";
import { switchProject } from "../project/manage.helper.ts";
import { createProject } from "../project/project.helper.ts";
import { watchSheet } from "../sheet/sync.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readProject, writeProject } from "../storage/projects.helper.ts";
import { closeTab } from "../tabs/closing.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { addPalette, changePalette } from "./change.helper.ts";
import { watchPalettes } from "./watch.helper.ts";



const [GOLD, RED] = [0xF2C14EFF, 0xFF0000FF];
const PLAIN = makePrefab();

/**
 * @description
 * A button whose label is gold
 */
const BUTTON: IKnownPrefab = { ...PLAIN, document: { ...PLAIN.document, palettes: [SHOP], textdraws: PLAIN.document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, ...GILDED } : textdraw) } };

let locks: FakeLocks;
let stops: ReadonlyArray<() => void> = [];

/**
 * @description
 * Have the browser keep a prefab, as whatever writes one does
 *
 * @param prefab - The prefab
 * @returns A promise that settles once it is known
 */
async function keep(prefab: IKnownPrefab): Promise<void> {
  const [, summary] = await writeProject(prefab.id, toPrefabProject(prefab), Date.now());

  useProjectStore.getState().keep(summary!, null);
  await vi.waitFor(() => expect(readPrefabs().get(prefab.id)?.version).toBe(prefab.version));
}

/**
 * @description
 * Read the gold label of a document
 *
 * @param document - The document, or nothing
 * @returns Its color, what that follows, and what of it is its own
 */
function label(document: IDocument | undefined): readonly [color: number | undefined, follows: string | undefined, own: ReadonlyArray<string> | undefined] {
  const textdraw = document?.textdraws.find(({ part, id }) => part === "label" || id === "label");

  return [textdraw?.color, textdraw?.named?.color?.color, textdraw?.own];
}

/**
 * @description
 * Read the document of the prefab as the browser keeps it
 *
 * @returns The document
 */
async function kept(): Promise<IDocument | undefined> {
  return (await readProject("p1"))[1]?.project.document;
}

/**
 * @description
 * Put a copy of the button into the project that is on
 */
function putButton(): void {
  const { groups, palettes, textdraws } = createCopyContent(BUTTON);

  useDocumentStore.getState().change("Add Button", document => insertTextDraws(document, textdraws, groups, null, palettes)[0]);
}

describe("a project on a tab that was not gone to since the window opened", () => {
  const BANK = makePalette("bank", { navy: 5 });

  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    keepPalettes(SHOP, BANK);
    await openTabs("one", "two", "three");
    await writeProject("two", createProject(createDocument({ name: "two", palettes: [SHOP, BANK], textdraws: [createTextDraw({ id: "label", name: "label", ...GILDED }), createTextDraw({ id: "b", name: "b", color: 5, named: { color: { palette: "bank", color: "navy" } } })] })), 2000);
    stops = [watchProject(0), watchPalettes()];
  });

  afterEach(async () => {
    stops.forEach(stop => stop());
    await keepProjects();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should follow all it missed as it is read, as if it had been there", async () => {
    changePalette("shop", () => regild(1));
    changePalette("shop", () => regild(RED));
    await goToTab("two");

    const { history } = useDocumentStore.getState();

    expect(label(history.present.state)).toEqual([RED, "gold", undefined]);
    expect(history.past).toHaveLength(1);
    expect(undoLabel(history)).toBe("Change gold");

    useDocumentStore.getState().undo();

    // It came from another tab, and is taken back in this one alone.
    expect(label(useDocumentStore.getState().history.present.state)).toEqual([GOLD, "gold", undefined]);
    expect(usePaletteStore.getState().palettes[0]).toEqual(regild(RED));

    // It missed nothing more, and is as it was left once it is gone to again.
    await goToTab("one");
    await goToTab("two");

    expect(label(useDocumentStore.getState().history.present.state)).toEqual([GOLD, "gold", undefined]);
  });

  it("should have a color be what it was as that was deleted, and follow again once that alone is undone", async () => {
    changePalette("shop", () => regild(RED));
    changePalette("shop", palette => ({ ...palette, colors: palette.colors.filter(({ id }) => id !== "gold") }));
    await goToTab("two");

    expect(label(useDocumentStore.getState().history.present.state)).toEqual([RED, undefined, undefined]);

    await goToTab("one");
    useDocumentStore.getState().undo();

    expect(label(findWork("two")?.document.history.present.state)).toEqual([RED, "gold", undefined]);
  });

  it("should have no step for what was undone before it is read, nor for what is of no palette it has", async () => {
    changePalette("shop", () => null);
    useDocumentStore.getState().undo();
    changePalette("bank", palette => palette);
    addPalette(makePalette("new", {}));
    await goToTab("two");

    expect(label(useDocumentStore.getState().history.present.state)).toEqual([GOLD, "gold", undefined]);
    expect(useDocumentStore.getState().history.past).toHaveLength(0);
  });

  it("should be left alone where its tab was closed before that", async () => {
    await closeTab("two");
    changePalette("shop", () => regild(RED));
    await switchProject("two");

    expect(label(useDocumentStore.getState().history.present.state)).toEqual([GOLD, "gold", undefined]);
  });
});

describe("a prefab that follows a palette", () => {
  beforeEach(async () => {
    locks = new FakeLocks();
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    Object.defineProperty(navigator, "locks", { value: locks, configurable: true });
    keepPalettes(SHOP);
    await openTabs("one", "two");
    stops = [watchProject(0), watchLibrary(), watchPalettes()];
    await keep(BUTTON);
    putButton();
  });

  afterEach(async () => {
    stops.forEach(stop => stop());
    await keepProjects();
    closeDatabase();
    Reflect.deleteProperty(navigator, "locks");
    vi.unstubAllGlobals();
  });

  it("should go along with the palette though nobody has it open, in the version it was, with its copies as they are", async () => {
    changePalette("shop", () => regild(RED));

    expect(label(useDocumentStore.getState().history.present.state)).toEqual([RED, "gold", undefined]);

    await vi.waitFor(() => expect(label(readPrefabs().get("p1")?.document)).toEqual([RED, "gold", undefined]));

    expect(label(await kept())).toEqual([RED, "gold", undefined]);
    expect(readPrefabs().get("p1")?.version).toBe(BUTTON.version);
    expect(listNewer(useDocumentStore.getState().history.present.state)).toEqual([]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Change gold");

    useDocumentStore.getState().undo();
    await vi.waitFor(async () => expect(label(await kept())).toEqual([GOLD, "gold", undefined]));
  });

  it("should keep what was typed in its text, which says the color it has then", async () => {
    const project = toPrefabProject(BUTTON);
    const [, summary] = await writeProject("p1", { ...project, editor: { ...project.editor, sheet: `// Mine\n${printSheet({ ...BUTTON.document, palettes: [] })}` } }, Date.now());

    useProjectStore.getState().keep(summary!, null);
    changePalette("shop", () => regild(RED));
    await vi.waitFor(async () => expect(label(await kept())).toEqual([RED, "gold", undefined]));

    const sheet = (await readProject("p1"))[1]?.project.editor.sheet;

    expect(sheet).toMatch(/^\/\/ Mine\n/);
    expect(sheet).toContain("$gold: #FF0000FF;");
    expect(sheet).toContain("color: $gold;");
    expect(sheet).not.toContain("#F2C14E");

    // It is the text of the prefab as it is, of which nothing is to be said.
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    stops = [...stops, watchSheet()];
    await switchProject("p1");

    expect(useSheetStore.getState().said?.reading.source).toBe(sheet);
    expect(useSheetStore.getState().note).toBeNull();
  });

  it("should take every change in its turn, though the next comes before the browser has kept the one before", async () => {
    changePalette("shop", palette => ({ ...palette, colors: palette.colors.filter(({ id }) => id !== "gold") }));
    changePalette("shop", palette => ({ ...palette, name: "Bank" }));

    expect(label(useDocumentStore.getState().history.present.state)).toEqual([GOLD, undefined, undefined]);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();
    changePalette("shop", palette => withPaletteColor(palette, { id: "gold", name: "gold", color: 7 }));

    await vi.waitFor(async () => expect(label(await kept())).toEqual([7, "gold", undefined]));

    expect((await kept())?.palettes).toEqual([regild(7)]);
    expect(label(useDocumentStore.getState().history.present.state)).toEqual([7, "gold", undefined]);
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.version).toBe(BUTTON.version));
  });

  it("should follow a color again whose deletion is undone, though it was opened or closed since", async () => {
    const drop = (): boolean => changePalette("shop", palette => ({ ...palette, colors: palette.colors.filter(({ id }) => id !== "gold") }));

    // Deleted while nobody had it open, and undone while it is.
    drop();
    await vi.waitFor(async () => expect(label(await kept())).toEqual([GOLD, undefined, undefined]));
    await switchProject("p1");
    await goToTab("one");
    useDocumentStore.getState().undo();

    expect(label(findWork("p1")?.document.history.present.state)).toEqual([GOLD, "gold", undefined]);

    // And the other way around.
    drop();

    expect(label(findWork("p1")?.document.history.present.state)).toEqual([GOLD, undefined, undefined]);

    await closeTab("p1");
    useDocumentStore.getState().undo();
    await vi.waitFor(async () => expect(label(await kept())).toEqual([GOLD, "gold", undefined]));

    expect(label(useDocumentStore.getState().history.present.state)).toEqual([GOLD, "gold", undefined]);
  });

  it("should be left to the window that has it open", async () => {
    await locks.request(`${PROJECT_LOCK_PREFIX}p1`, { ifAvailable: true }, async () => {
      changePalette("shop", () => regild(RED));
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(label(await kept())).toEqual([GOLD, "gold", undefined]);
    });
  });

  it("should be a project like any other while it is open", async () => {
    await switchProject("p1");
    await goToTab("one");
    changePalette("shop", () => regild(RED));

    expect(label(findWork("p1")?.document.history.present.state)).toEqual([RED, "gold", undefined]);
    expect(undoLabel(findWork("p1")!.document.history)).toBe("Change gold");

    await vi.waitFor(async () => expect(label(await kept())).toEqual([RED, "gold", undefined]));
    expect(readPrefabs().get("p1")?.version).toBe(BUTTON.version);
  });

  it("should bring its palette to the projects whose copies follow it from a number to a color, whether their tab is on or not", async () => {
    leaveFor(createDocument({ name: "bare" }));

    const { groups, textdraws } = createCopyContent(PLAIN);

    useDocumentStore.getState().change("Add Button", document => insertTextDraws(document, textdraws, groups)[0]);
    await keep({ ...revisePrefab(PLAIN, "label", { named: { color: follow("ink") }, color: 0x10141FFF }), document: { ...BUTTON.document, textdraws: BUTTON.document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, named: { color: follow("ink") }, color: 0x10141FFF } : textdraw) } });

    for (const id of ["bare", "one"]) {
      await vi.waitFor(() => expect(label(findWork(id)?.document.history.present.state)).toEqual([0x10141FFF, "ink", undefined]));

      const { state } = findWork(id)!.document.history.present;

      expect(state.palettes).toEqual([SHOP]);
      expect(dropLooseColors(state)).toBe(state);
    }
  });

  it("should bring what its copies follow from now on in the colors of the browser, though it was kept with others", async () => {
    leaveFor(createDocument({ name: "bare" }));

    const { groups, textdraws } = createCopyContent(PLAIN);

    useDocumentStore.getState().change("Add Button", document => insertTextDraws(document, textdraws, groups)[0]);
    await goToTab("two");
    // As one that came from somebody whose gold is another.
    await keep({ ...revisePrefab(PLAIN, "label", {}), document: { ...BUTTON.document, palettes: [regild(9)], textdraws: BUTTON.document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, color: 9 } : textdraw) } });
    await vi.waitFor(() => expect(label(findWork("bare")?.document.history.present.state)).toEqual([GOLD, "gold", undefined]));

    expect(findWork("bare")?.document.history.present.state.palettes).toEqual([SHOP]);
  });

  it("should take its palette along as its copies follow it to a number, from the tabs that are not on and from a prefab that holds one and is open nowhere", async () => {
    const card = { ...makePrefab("p2", "Card"), document: { ...useDocumentStore.getState().history.present.state, name: "Card" } };

    await keep(card);
    await goToTab("two");
    await keep({ ...revisePrefab(PLAIN, "label", {}), document: { ...PLAIN.document, textdraws: PLAIN.document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, color: 5 } : textdraw) } });

    await vi.waitFor(async () => {
      for (const document of [findWork("one")?.document.history.present.state, (await readProject("p2"))[1]?.project.document]) {
        expect(label(document)).toEqual([5, undefined, undefined]);
        expect(document?.palettes).toEqual([]);
      }
    });
  });

  it("should have its colors and its palettes brought together whatever changes it from outside, open on a tab that is not on or not at all", async () => {
    const paint = (color: number) => (document: IDocument): IDocument => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, color } : textdraw) });

    await changePrefab("p1", "Change color", paint(0xF2C14E80));

    expect((await kept())?.textdraws.find(({ id }) => id === "label")?.named).toEqual({ color: follow("gold", 0x80) });

    await switchProject("p1");
    await goToTab("one");
    await changePrefab("p1", "Change color", paint(5));

    const document = findWork("p1")?.document.history.present.state;

    expect(label(document)).toEqual([5, undefined, undefined]);
    expect(document?.palettes).toEqual([]);
  });
});
