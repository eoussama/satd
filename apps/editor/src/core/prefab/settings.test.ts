import type { IDocument, ITextDraw } from "@satd/model";

import type { ITestClipboard } from "../../test/clipboard.ts";

import { createDocument, findSetting, listGroupTextDraws, listTakers } from "@satd/model";
import { changeSetting, ECopyChange, removeSetting, takeSetting } from "@satd/prefab";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { nest } from "../../test/groups.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { editPrefabAlone, giveCopy, makeCard, onTextDraw, readGiven } from "../../test/settings.ts";
import { leaveFor, openTabs } from "../../test/tabs.ts";
import { copySelection, cutSelection, pasteText } from "../clipboard/clipboard.helper.ts";
import { duplicateCommand } from "../commands/duplicate.command.ts";
import { ungroupSelection } from "../group/change.helper.ts";
import { changeFrame } from "../group/frame.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { listMeantOwn, makeMeantUnique, readCopies } from "./copies.helper.ts";
import { followEverywhere } from "./follow.helper.ts";
import { hasGiven } from "./given.helper.ts";



/*
 * What a copy was given for the settings of its prefab, through everything that happens to a project.
 */

/**
 * @description
 * Read the document of the project that is on
 *
 * @returns The document
 */
function read(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Find a TextDraw of the project that is on
 *
 * @param name - Its name
 * @returns The TextDraw
 */
function find(name: string): ITextDraw {
  return read().textdraws.find(textdraw => textdraw.name === name)!;
}

/**
 * @description
 * Change the card as it would be on its own tab, and have all that follows it do so
 *
 * @param change - Changes what is in it
 * @returns A promise that settles once it does
 */
async function reviseCard(change: (document: IDocument) => IDocument): Promise<void> {
  const before = usePrefabStore.getState().prefabs.find(({ id }) => id === "card")!;
  const { id, prefab } = useProjectStore.getState();
  const state = useDocumentStore.getState();

  editPrefabAlone(before);
  useDocumentStore.getState().change("Change", change);

  const version = before.version + 1000;
  const after = { ...before, document: read(), version, shaped: version };

  useProjectStore.setState({ id, prefab });
  useDocumentStore.setState(state);
  usePrefabStore.getState().put(after);
  await followEverywhere(after, before);
}

describe("what a copy is given for a setting", () => {
  let clipboard: ITestClipboard;

  beforeEach(() => {
    clipboard = giveClipboard();
    knowPrefabs(makeCard());
    editCopies(nest("other"), makeCard(), 0, 100);
  });

  it("should be one step, and be undone and redone with all that it moved", () => {
    const before = read();

    giveCopy("Card 2", "stock", 10);

    expect(find("bar_fill2").textSize.x).toBeCloseTo(find("bar_fill").textSize.x / 8, 2);

    useDocumentStore.getState().undo();
    expect(read()).toBe(before);

    useDocumentStore.getState().redo();
    expect(readGiven("Card 2", "stock")).toBe(10);
  });

  it("should bring corners in with the copy still selected, and hidden where all of that is", () => {
    const { select, setHidden } = useDocumentStore.getState();

    select([], ["Card 2"]);
    setHidden(useDocumentStore.getState().selection, true);

    const { length } = read().textdraws;

    giveCopy("Card 2", "corner", 6);

    const { hidden, selectedGroups, selection } = useDocumentStore.getState();

    expect(read().textdraws).toHaveLength(length + 5);
    expect(selectedGroups).toEqual(["Card 2"]);
    expect(selection).toHaveLength(listGroupTextDraws(read(), ["Card 2"]).length);
    expect(selection.every(id => hidden.has(id))).toBe(true);
  });

  it("should stay as the prefab is changed, which all else follows", async () => {
    giveCopy("Card 2", "accent", 0xFF0000FF);
    await reviseCard(document => changeSetting(changeSetting(document, "accent", { given: { value: 0x00FF00FF } }), "name", { given: { value: "Knife" } }));

    expect([find("price").color, find("price2").color]).toEqual([0x00FF00FF, 0xFF0000FF]);
    expect([find("title").text, find("title2").text]).toEqual(["Knife", "Knife"]);
    expect(readGiven("Card 2", "accent")).toBe(0xFF0000FF);
  });

  it("should be there again as a setting that was taken out of the prefab comes back with an undo, and show nowhere meanwhile", async () => {
    giveCopy("Card 2", "accent", 0xFF0000FF);
    useDocumentStore.getState().select([], ["Card 2"]);
    await reviseCard(document => removeSetting(document, "accent"));

    expect(find("price2").color).toBe(0xF2C14EFF);
    expect(hasGiven(readCopies())).toBe(false);
    expect(listMeantOwn()).toEqual([]);

    await reviseCard(() => makeCard().document);

    expect(find("price2").color).toBe(0xFF0000FF);
    expect(hasGiven(readCopies())).toBe(true);
  });

  it("should be put back unless all of the copy is locked", () => {
    const changes = [{ kind: ECopyChange.SETTING, setting: "accent" }];

    giveCopy("Card 2", "accent", 0xFF0000FF);
    useDocumentStore.getState().select([], ["Card 2"]);
    useDocumentStore.getState().setLocked([find("title2").id], true);
    expect(listMeantOwn().map(([, own]) => own)).toEqual([changes]);

    useDocumentStore.getState().setLocked(useDocumentStore.getState().selection, true);
    expect(listMeantOwn()).toEqual([]);
  });

  it("should be what a word is that is typed over the one text that takes it", () => {
    useDocumentStore.getState().change("Edit text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === "title2" ? { ...textdraw, text: "Rifle" } : textdraw) }));

    expect(readGiven("Card 2", "name")).toBe("Rifle");
    expect(find("title2")).not.toHaveProperty("own");
  });

  it("should go along as the copy is duplicated, and as it is copied to another project", async () => {
    giveCopy("Card 2", "accent", 0xFF0000FF);
    useDocumentStore.getState().select([], ["Card 2"]);
    void duplicateCommand.run();

    expect(readGiven("Card 3", "accent")).toBe(0xFF0000FF);

    await copySelection();
    useProjectStore.setState({ id: "elsewhere" });
    useDocumentStore.getState().open(createDocument({ name: "Elsewhere" }));
    pasteText(clipboard.text, null);

    expect(read().groups.filter(({ copy }) => copy !== undefined).map(({ id }) => readGiven(id, "accent"))).toEqual([0xFF0000FF]);
  });

  it("should keep the corners round and the bar even as the copy is made larger", () => {
    giveCopy("Card 2", "corner", 6);
    useDocumentStore.getState().select([], ["Card 2"]);

    const { textSize } = find("button_top_left");

    changeFrame("Resize", { width: 148 });
    changeFrame("Resize", { height: 116 });

    expect(find("button_top_left").textSize).toEqual(textSize);
    expect(read().textdraws.every(({ own }) => own === undefined)).toBe(true);
    expect(find("button_fill2").textSize.y).toBeGreaterThan(30);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();
    expect(find("button_fill2").textSize.y).toBeCloseTo(18, 3);
  });

  it("should be what is ready-made in it is set to once it follows nothing, whether it is made unique or taken apart", () => {
    giveCopy("Card 2", "corner", 6);

    for (const act of [makeMeantUnique, ungroupSelection]) {
      const before = read().textdraws.map(({ group: _group, own: _own, part: _part, ...rest }) => rest);

      useDocumentStore.getState().select([], ["Card 2"]);
      act();

      const button = read().groups.find(({ id }) => id === "button 2");

      expect(button?.piece).toMatchObject({ kind: "button", values: { text: "Buy", corner: 6, color: 0xF2C14EFF } });
      expect(read().groups.find(({ id }) => id === "Card 2")?.copy).toBeUndefined();
      expect(read().textdraws.map(({ group: _group, own: _own, part: _part, ...rest }) => rest)).toEqual(before);
      useDocumentStore.getState().undo();
    }
  });
});

describe("the settings of a prefab on its own tab", () => {
  let clipboard: ITestClipboard;

  beforeEach(() => {
    clipboard = giveClipboard();
    editPrefabAlone(makeCard());
  });

  it("should be one value, whatever changes something that takes one", () => {
    useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === "bar_fill" ? { ...textdraw, color: 5 } : textdraw) }));

    expect(findSetting(read(), "accent")?.value).toBe(5);
    expect([find("price").color, find("button_fill").color]).toEqual([5, 5]);

    useDocumentStore.getState().undo();
    expect(read()).toBe(useDocumentStore.getState().history.present.state);
    expect(find("price").color).toBe(0xF2C14EFF);
  });

  it("should be taken by what is duplicated and pasted in there, and by nothing that is pasted elsewhere", async () => {
    const count = (): number => listTakers(read()).filter(({ setting }) => setting === "accent").length;

    useDocumentStore.getState().select(["price"]);
    void duplicateCommand.run();
    expect(count()).toBe(4);

    useDocumentStore.getState().select(["price"]);
    await copySelection();
    pasteText(clipboard.text, null);
    expect(count()).toBe(5);

    const other = makeCard();

    editPrefabAlone({ ...other, id: "other" });
    pasteText(clipboard.text, null);
    expect(count()).toBe(3);
    expect(find("price2").color).toBe(0xF2C14EFF);
  });

  it("should come back with the one thing that took it, as that is cut and pasted", () => {
    const settings = read().settings?.map(({ id }) => id);

    useDocumentStore.getState().select(["title"]);
    void cutSelection();
    expect(findSetting(read(), "name")).toBeUndefined();

    pasteText(clipboard.text, null);
    expect(findSetting(read(), "name")).toEqual(findSetting(makeCard().document, "name"));
    expect(find("title").settings).toEqual({ text: "name" });
    expect(read().settings?.map(({ id }) => id).toSorted()).toEqual(settings?.toSorted());
  });

  it("should be none in a project that is no prefab", () => {
    useProjectStore.setState({ prefab: null });
    useDocumentStore.getState().change("Change", document => takeSetting(document, [onTextDraw("title", "color")], "accent"));

    expect(read()).not.toHaveProperty("settings");
    expect(listTakers(read())).toEqual([]);
  });

  it("should each be taken on by a copy of another prefab that is in there, as its own", () => {
    const button = makePrefab();

    knowPrefabs(button);
    editCopies(read(), button, 0);
    useDocumentStore.getState().change("Add", document => takeSetting(document, [onTextDraw("label", "color")], "accent"));

    expect(find("label")).toMatchObject({ color: 0xF2C14EFF, own: ["color"], settings: { color: "accent" } });
  });
});

describe("a copy on a tab that is not on", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    closeDatabase();
    await openTabs("one", "two");
  });

  it("should follow the prefab, and keep what it was given", async () => {
    knowPrefabs(makeCard());
    leaveFor({ ...editCopies(nest(), makeCard(), 0, 100), name: "three" });
    giveCopy("Card 2", "stock", 10);

    const { textSize } = find("bar_fill2");

    await goToTab("one");
    await reviseCard(document => changeSetting(document, "stock", { given: { value: 50 } }));

    const aside = findWork("three")!.document.history.present.state;

    expect(aside.textdraws.find(({ name }) => name === "bar_fill2")?.textSize).toEqual(textSize);
    expect(aside.textdraws.find(({ name }) => name === "bar_fill")?.textSize.x).toBeCloseTo(textSize.x * 5, 1);
  });
});
