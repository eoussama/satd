import type { IDocument } from "@satd/model";
import type { IKnownPrefab } from "../types/prefab.type.ts";

import { undoLabel } from "@satd/history";
import { createDocument, dropLooseColors, withPaletteColor } from "@satd/model";
import { createCopyContent } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { follow, GILDED, keepPalettes, regild, SHOP } from "../../test/palettes.ts";
import { makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { leaveFor, openTabs } from "../../test/tabs.ts";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { listNewer } from "../prefab/follow.helper.ts";
import { toPrefabProject, watchLibrary } from "../prefab/library.helper.ts";
import { readPrefabs } from "../prefab/own.helper.ts";
import { keepProjects, watchProject } from "../project/autosave.helper.ts";
import { switchProject } from "../project/manage.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readProject, writeProject } from "../storage/projects.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { changePalette } from "./change.helper.ts";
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
});
