import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { TQuestion } from "../types/question.type.ts";

import { createCopyContent } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { nest } from "../../test/groups.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { openTabs } from "../../test/tabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { pasteText } from "../clipboard/clipboard.helper.ts";
import { DATABASE_NAME, PROJECTS_STORE } from "../consts/storage.const.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { keepProjects, watchProject } from "../project/autosave.helper.ts";
import { openFiles } from "../project/batch.helper.ts";
import { showProject } from "../project/session.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readProject, writeProject } from "../storage/projects.helper.ts";
import { serializePrefabs } from "./file.helper.ts";
import { importPrefabs, importPrefabText } from "./import.helper.ts";
import { toPrefabProject, watchLibrary } from "./library.helper.ts";
import { readPrefabs } from "./own.helper.ts";



const BUTTON = makePrefab();
const { groups, textdraws } = createCopyContent(BUTTON);
const CARD: IKnownPrefab = { ...makePrefab("p2", "Card"), document: { ...insertTextDraws(nest("x"), textdraws, groups)[0], name: "Card" } };
const OLDER = { ...revisePrefab(BUTTON, "label", { text: "Older" }), version: 500, shaped: 500 };

let fake: IFakeIndexedDb;
let toasts: ReadonlyArray<IAskedToast> = [];
let stops: ReadonlyArray<() => void> = [];

/**
 * @description
 * Answer the next question the editor asks, and keep what it asked
 *
 * @param answer - The answer
 * @returns The questions that were asked
 */
function answer(answer: (typeof EAnswer)[keyof typeof EAnswer]): Array<TQuestion> {
  const asked: Array<TQuestion> = [];

  vi.spyOn(useDialogStore.getState(), "ask").mockImplementation(async (question) => {
    asked.push(question);

    return answer;
  });

  return asked;
}

/**
 * @description
 * Read what the label of a prefab says
 *
 * @param id - The id of the prefab
 * @returns The text
 */
function label(id: string = "p1"): string | undefined {
  return readPrefabs().get(id)?.document.textdraws.find(textdraw => textdraw.id === "label")?.text;
}

describe("taking prefabs in from elsewhere", () => {
  beforeEach(async () => {
    const recorded = recordToasts();

    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    await openTabs("one");
    ({ toasts } = recorded);
    stops = [recorded.stop, watchProject(0), watchLibrary()];
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    stops.forEach(stop => stop());
    await keepProjects();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should keep those that are not here under the ids and in the versions they have, and leave the project as it is", async () => {
    const { history } = useDocumentStore.getState();

    expect(await importPrefabs([CARD, BUTTON], "cards.tdp")).toEqual(["p2", "p1"]);
    expect(new Set(usePrefabStore.getState().prefabs)).toEqual(new Set([BUTTON, CARD]));
    expect((await readProject("p2"))[1]?.summary.isPrefab).toBe(true);
    expect(useDocumentStore.getState().history).toBe(history);
    expect(toasts.at(-1)?.description).toBe("Card and Button are among your prefabs.");
    expect(useToolStore.getState().picked.prefab).toBe("p2");
  });

  it("should leave one alone that is here just as it is, whatever its version, and say so", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    await importPrefabs([{ ...BUTTON, version: 9 }], "button.tdp");

    expect(readPrefabs().get("p1")?.version).toBe(1000);
    expect(toasts.at(-1)?.description).toBe("Button is among your prefabs already, just as button.tdp has it.");
  });

  it("should take the later version of one that holds the same, for what is a copy of that not to be newer than the prefab", async () => {
    const asked = answer(EAnswer.FIRST);

    await importPrefabs([BUTTON], "button.tdp");
    await importPrefabs([{ ...BUTTON, version: 3000 }], "button.tdp");
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.version).toBe(3000));

    expect(asked).toEqual([]);
  });

  it("should have none hold another that holds it, in one file or together with what is here", async () => {
    const holder = (id: string, name: string, held: string): IKnownPrefab => ({ ...CARD, id, document: { ...CARD.document, name, groups: CARD.document.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, prefab: held } }) } });
    const held = (id: string): Array<string | undefined> => readPrefabs().get(id)!.document.groups.map(({ copy }) => copy?.prefab);

    await importPrefabs([holder("p5", "A", "p6"), holder("p6", "B", "p5")], "odd.tdp");
    await importPrefabs([holder("p7", "C", "p5"), holder("p8", "D", "p7")], "odd.tdp");

    expect([held("p5"), held("p6"), held("p7"), held("p8")]).toEqual([["p6", undefined], [undefined, undefined], ["p5", undefined], ["p7", undefined]]);
  });

  it("should ask which to keep of one that is here and another, and keep the one that is here", async () => {
    await importPrefabs([BUTTON], "button.tdp");

    const asked = answer(EAnswer.FIRST);

    expect(await importPrefabs([OLDER], "button.tdp")).toEqual([]);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({ title: "Which Button do you want to keep?", alternative: "Keep both", versions: [{ title: "In this browser", changedAt: 1000 }, { title: "From button.tdp", changedAt: 500 }] });
    expect(label()).toBe("Button");
  });

  it("should put the other in its place as a newer version, which the copies in the projects follow", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    useDocumentStore.getState().change("Add Button", document => insertTextDraws(document, textdraws, groups)[0]);
    answer(EAnswer.SECOND);
    await importPrefabs([OLDER], "button.tdp");
    await vi.waitFor(() => expect(label()).toBe("Older"));

    expect(readPrefabs().get("p1")?.version).toBeGreaterThan(1000);
    await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.textdraws.find(({ part }) => part === "label")?.text).toBe("Older"));
  });

  it("should leave the one in its place on the screen and over the background it had, with what was hidden in it", async () => {
    await importPrefabs([BUTTON], "button.tdp");

    const { editor, ...rest } = toPrefabProject(BUTTON);
    const own = { hidden: ["label"], screen: { width: 640, height: 480 }, background: { kind: EBackground.COLOR, color: 0x336699FF } };

    await writeProject("p1", { ...rest, editor: { ...editor, ...own, sheet: "text \"Button\"" } }, 2000);
    answer(EAnswer.SECOND);
    await importPrefabs([OLDER], "button.tdp");
    await vi.waitFor(() => expect(label()).toBe("Older"));

    expect((await readProject("p1"))[1]?.project.editor).toMatchObject({ ...own, sheet: null });
  });

  it("should be a step of the prefab where that is open", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    showProject("p1", toPrefabProject(BUTTON));
    answer(EAnswer.SECOND);
    await importPrefabs([OLDER], "button.tdp");

    expect(useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "label")?.text).toBe("Older");

    useDocumentStore.getState().undo();

    expect(useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "label")?.text).toBe("Button");
  });

  it("should keep both under ids of their own, with what came along holding the one it came with", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    answer(EAnswer.ALTERNATIVE);

    const [card, button] = await importPrefabs([CARD, OLDER], "cards.tdp");

    expect(card).toBe("p2");
    expect(button).not.toBe("p1");
    expect(label()).toBe("Button");
    expect(label(button)).toBe("Older");
    expect(readPrefabs().get("p2")?.document.groups[0]?.copy?.prefab).toBe(button);
  });

  it("should leave a record alone that cannot be read, and take the prefab in under another id", async () => {
    const odd = { version: 1, id: "p1", name: "Odd", count: 1, updatedAt: 1, isPrefab: true, project: "{" };

    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set("p1", odd);

    const [id] = await importPrefabs([BUTTON], "button.tdp");

    expect(id).not.toBe("p1");
    expect(fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.get("p1")).toEqual(odd);
  });

  it("should never take the place of a project that has the id", async () => {
    const [id] = await importPrefabs([{ ...BUTTON, id: "one" }], "button.tdp");

    expect(id).not.toBe("one");
    expect((await readProject("one"))[1]?.project.document.name).toBe("one");
  });

  it("should say what is wrong with a text, and that the storage is full", async () => {
    await importPrefabText("{}", "x.tdp");
    expect(toasts.at(-1)?.description).toBe("No prefab was taken from x.tdp. There are no SATD prefabs in it.");

    fake.full = true;
    expect(await importPrefabs([BUTTON], "button.tdp")).toEqual([]);
    expect(toasts.at(-1)?.description).toMatch(/^Button could not be kept in this browser\./);
  });

  it("should come from what is pasted, and from a file that is opened, for which no project is", async () => {
    pasteText(serializePrefabs([BUTTON]), null);
    await vi.waitFor(() => expect(label()).toBe("Button"));

    expect(useDocumentStore.getState().history.past).toEqual([]);

    await openFiles([{ file: new File([serializePrefabs([CARD])], "card.tdp"), handle: null }]);

    expect(readPrefabs().has("p2")).toBe(true);
    expect(useDocumentStore.getState().history.present.state.name).toBe("one");
  });
});
