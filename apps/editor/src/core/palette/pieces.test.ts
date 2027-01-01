import type { IDocument, IPalette } from "@satd/model";
import type { ITestClipboard } from "../../test/clipboard.ts";

import { createDocument, EColorField, EPieceKind, EPieceSetting, withNamedSetting } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { follow, keepPalettes, makePalette, regild, SHOP } from "../../test/palettes.ts";
import { putPiece } from "../../test/pieces.ts";
import { leaveFor, openTabs } from "../../test/tabs.ts";
import { copySelection, cutSelection, pasteText } from "../clipboard/clipboard.helper.ts";
import { getSelectedUnits } from "../group/unit.helper.ts";
import { editPieces } from "../piece/value.helper.ts";
import { parsePrefabs, serializePrefabs } from "../prefab/file.helper.ts";
import { importPrefabs } from "../prefab/import.helper.ts";
import { readPrefabs } from "../prefab/known.helper.ts";
import { watchLibrary } from "../prefab/library.helper.ts";
import { makePrefab } from "../prefab/make.helper.ts";
import { changePrefab } from "../prefab/manage.helper.ts";
import { addPrefab } from "../prefab/place.helper.ts";
import { keepProjects, watchProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { changePalette } from "./change.helper.ts";
import { watchPalettes } from "./watch.helper.ts";



/*
 * What is ready-made follows the colors of palettes through what it is set to, and each of its parts does with it, wherever it goes: into a prefab and its copies,
 * a file of prefabs, the clipboard, and the projects that are not on. Whoever takes it somewhere has nothing to do with the palettes for that.
 */

const [GOLD, INK, RED] = [0xF2C14EFF, 0x10141FFF, 0xFF0000FF];

/**
 * @description
 * What the button of the tests follows with the color it is filled with, and with that of what stands on it
 */
const BOTH: ReadonlyArray<string | undefined> = ["gold", "ink"];

let clipboard: ITestClipboard;
let stops: ReadonlyArray<() => void> = [];

/**
 * @description
 * Read the document of the project that is on
 *
 * @returns The document
 */
function document(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Read the colors of a rounded button: what it is set to, and what its label and its other parts have
 *
 * @param from - The document it is in, that of the project that is on unless given
 * @returns Each color with what it follows, without those that are there more than once
 */
function read(from: IDocument | undefined = document()): ReadonlyArray<string> {
  const said = from?.groups.filter(isPiece).flatMap(({ piece }) => [EPieceSetting.COLOR, EPieceSetting.TEXT_COLOR].map(key => `set ${piece.values[key]} ${piece.named?.[key]?.color}`)) ?? [];
  const parts = from?.textdraws.filter(({ group }) => group !== null).map(({ color, named, text }) => `${text === "Button" ? "text" : "part"} ${color} ${named?.[EColorField.COLOR]?.color}`) ?? [];

  return [...new Set([...said, ...parts])].toSorted();
}

/**
 * @description
 * Tell what the parts of the button are to have
 *
 * @param fill - The color it is filled with
 * @param text - The color of what stands on it
 * @param follows - What the two follow, gold and ink unless given
 * @returns What `read` finds in a copy of a prefab, which is not set itself
 */
function toParts(fill: number, text: number, follows: ReadonlyArray<string | undefined> = BOTH): ReadonlyArray<string> {
  return [`part ${fill} ${follows[0]}`, `text ${text} ${follows[1]}`];
}

/**
 * @description
 * Tell what the button is to have, and its parts with it
 *
 * @param fill - The color it is filled with
 * @param text - The color of what stands on it
 * @param follows - What the two follow, gold and ink unless given
 * @returns What `read` finds
 */
function toWhole(fill: number, text: number, follows: ReadonlyArray<string | undefined> = BOTH): ReadonlyArray<string> {
  return [...toParts(fill, text, follows), `set ${fill} ${follows[0]}`, `set ${text} ${follows[1]}`].toSorted();
}

/**
 * @description
 * Put a gold button with ink on it into the project that is on, selected
 */
function putButton(): void {
  const { change } = useDocumentStore.getState();

  change("Add Rounded button", before => putPiece({ ...before, palettes: [SHOP] }, EPieceKind.BUTTON));
  change("Change color", before => editPieces(before, ["button"], piece => withNamedSetting(withNamedSetting(piece, EPieceSetting.COLOR, follow("gold")), EPieceSetting.TEXT_COLOR, follow("ink"))));
  useDocumentStore.getState().select([], ["button"]);
}

/**
 * @description
 * Take every palette out of the browser, as another one has none
 */
function forgetPalettes(): void {
  usePaletteStore.setState({ palettes: [] });
}

/**
 * @description
 * Take gold out of the palette of the tests
 *
 * @param palette - The palette
 * @returns The palette without it
 */
function withoutGold(palette: IPalette): IPalette {
  return { ...palette, colors: palette.colors.filter(({ id }) => id !== "gold") };
}

describe("what is ready-made and follows a palette", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    clipboard = giveClipboard();
    keepPalettes(SHOP);
    await openTabs("one", "two");
    stops = [watchProject(0), watchLibrary(), watchPalettes()];
    putButton();
  });

  afterEach(async () => {
    stops.forEach(stop => stop());
    await keepProjects();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should go along with every change of that, as its parts do, and be as it was once the change is undone", async () => {
    expect(read()).toEqual(toWhole(GOLD, INK));

    changePalette("shop", () => regild(RED));

    expect(read()).toEqual(toWhole(RED, INK));

    changePalette("shop", withoutGold);

    expect(read()).toEqual(toWhole(RED, INK, [undefined, "ink"]));

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();

    expect(read()).toEqual(toWhole(GOLD, INK));

    // From a tab that is not on it follows a color again that is back, and not one that was deleted for good.
    await goToTab("two");
    changePalette("shop", withoutGold);

    expect(read(findWork("one")?.document.history.present.state)).toEqual(toWhole(GOLD, INK, [undefined, "ink"]));

    useDocumentStore.getState().undo();

    expect(read(findWork("one")?.document.history.present.state)).toEqual(toWhole(GOLD, INK));
  });

  it("should have what is worked out between two colors made anew in a tab that is not on as well, as it is in the one that is", async () => {
    const { change } = useDocumentStore.getState();
    const strips = (from: IDocument | undefined): ReadonlyArray<number> | undefined => from?.textdraws.filter(({ group }) => group === "gradient").map(({ color }) => color);

    change("Add Gradient", before => putPiece(before, EPieceKind.GRADIENT, { from: 0x000000FF, steps: 3 }));
    change("Change to", before => editPieces(before, ["gradient"], piece => withNamedSetting(piece, EPieceSetting.TO, follow("gold"))));
    changePalette("shop", () => regild(0x808080FF));

    expect(strips(document())).toEqual([0x000000FF, 0x404040FF, 0x808080FF]);

    await goToTab("two");
    changePalette("shop", () => regild(0x404040FF));

    expect(strips(findWork("one")?.document.history.present.state)).toEqual([0x000000FF, 0x202020FF, 0x404040FF]);
  });

  it("should follow it still from a prefab that is made of it, and its copies with it", async () => {
    const steps = useDocumentStore.getState().history.past.length;
    const prefab = await makePrefab();

    expect(prefab?.document.palettes).toEqual([SHOP]);
    expect(read(prefab?.document)).toEqual(toWhole(GOLD, INK));
    // The copy follows the original, and is no longer set itself.
    expect(read()).toEqual(toParts(GOLD, INK));

    addPrefab(prefab!);
    changePalette("shop", () => regild(RED));

    expect(read()).toEqual(toParts(RED, INK));
    await vi.waitFor(() => expect(read(readPrefabs().get(prefab!.id)?.document)).toEqual(toWhole(RED, INK)));
    // It was not changed itself: nothing says that there is a newer one.
    expect(readPrefabs().get(prefab!.id)?.version).toBe(prefab?.version);

    await vi.waitFor(async () => {
      await changePrefab(prefab!.id, "Change color", before => editPieces(before, before.groups.filter(isPiece).map(({ id }) => id), piece => withNamedSetting(piece, EPieceSetting.COLOR, follow("ink"))));
      expect(read()).toEqual(toParts(INK, INK, ["ink", "ink"]));
    });

    while (useDocumentStore.getState().history.past.length > steps) {
      useDocumentStore.getState().undo();
    }

    expect(read()).toEqual(toWhole(GOLD, INK));

    while (useDocumentStore.getState().history.future.length > 0) {
      useDocumentStore.getState().redo();
    }

    expect(read()).toEqual(toParts(INK, INK, ["ink", "ink"]));
  });

  it("should bring its palette along in a file of prefabs, and have the colors of the browser it comes to where that has the palette", async () => {
    const prefab = await makePrefab();
    const text = serializePrefabs([prefab!]);
    const arrive = async (...palettes: ReadonlyArray<IPalette>): Promise<void> => {
      // Another browser has nothing of this one.
      await keepProjects();
      closeDatabase();
      vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
      usePrefabStore.setState({ prefabs: [] });
      forgetPalettes();
      keepPalettes(...palettes);

      const [, given] = parsePrefabs(text);

      expect(given?.[0]?.document).toEqual(prefab?.document);

      await importPrefabs(given ?? [], "shop.tdp");
      await vi.waitFor(() => expect(readPrefabs().size).toBe(1));
      leaveFor(createDocument({ name: `other ${palettes.length}` }));
      addPrefab(readPrefabs().get(prefab!.id)!);
    };

    await arrive();

    expect(read()).toEqual(toParts(GOLD, INK));
    expect(document().palettes).toEqual([SHOP]);

    useDocumentStore.getState().undo();

    expect([document().textdraws, document().palettes]).toEqual([[], []]);

    useDocumentStore.getState().redo();

    expect(read()).toEqual(toParts(GOLD, INK));

    await arrive(regild(RED));

    expect(read()).toEqual(toParts(RED, INK));
    expect(document().palettes).toEqual([regild(RED)]);
  });

  it("should bring its palette along as it is pasted where nobody has that, and have the gold there where somebody has", async () => {
    await copySelection();
    forgetPalettes();
    leaveFor(createDocument({ name: "bare" }));
    pasteText(clipboard.text, null);

    expect(read()).toEqual(toWhole(GOLD, INK));
    expect(document().palettes).toEqual([SHOP]);
    expect(getSelectedUnits()).toHaveLength(1);

    useDocumentStore.getState().undo();

    expect([document().groups, document().palettes]).toEqual([[], []]);

    useDocumentStore.getState().redo();
    changePalette("shop", () => regild(5));

    expect(read()).toEqual(toWhole(5, INK));

    // A project with a gold of its own, and a browser with another one, which goes before what comes.
    leaveFor(createDocument({ name: "gilded", palettes: [regild(6)] }));
    pasteText(clipboard.text, null);

    expect(read()).toEqual(toWhole(6, INK));

    forgetPalettes();
    keepPalettes(regild(RED));
    leaveFor(createDocument({ name: "red" }));
    pasteText(clipboard.text, null);

    expect(read()).toEqual(toWhole(RED, INK));
    expect(document().palettes).toEqual([regild(RED)]);
  });

  it("should be free of a color that a palette of the same name no longer has, with the color it came with", async () => {
    await copySelection();
    forgetPalettes();
    keepPalettes(makePalette("shop", { ink: 7 }, "Los Santos"));
    leaveFor(createDocument({ name: "bare" }));
    pasteText(clipboard.text, null);

    expect(read()).toEqual(toWhole(GOLD, 7, [undefined, "ink"]));
  });

  it("should take its palette along as it is cut, and have it back as that is undone", async () => {
    await cutSelection();

    expect([document().groups, document().palettes]).toEqual([[], []]);

    useDocumentStore.getState().undo();

    expect(read()).toEqual(toWhole(GOLD, INK));
    expect(document().palettes).toEqual([SHOP]);

    useDocumentStore.getState().redo();
    pasteText(clipboard.text, null);

    expect(read()).toEqual(toWhole(GOLD, INK));
  });
});
