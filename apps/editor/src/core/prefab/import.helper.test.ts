import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { TQuestion } from "../types/question.type.ts";

import { createCopyContent } from "@satd/prefab";
import { EAxis } from "@satd/snap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { openTabs } from "../../test/tabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { pasteText } from "../clipboard/clipboard.helper.ts";
import { DATABASE_NAME, PROJECTS_STORE } from "../consts/storage.const.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EAway } from "../enums/away.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { withGuides } from "../guide/keep.helper.ts";
import { shiftTextDraw } from "../move/move.helper.ts";
import { deleteInTurn, keepProjects, watchProject } from "../project/autosave.helper.ts";
import { openFiles } from "../project/batch.helper.ts";
import { switchProject } from "../project/manage.helper.ts";
import { showProject } from "../project/session.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readProject, writeProject } from "../storage/projects.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { serializePrefabs } from "./file.helper.ts";
import { listNewer } from "./follow.helper.ts";
import { importPrefabs, importPrefabText } from "./import.helper.ts";
import { readPrefabs } from "./known.helper.ts";
import { toPrefabProject, watchLibrary } from "./library.helper.ts";
import { renamePrefab } from "./manage.helper.ts";



const BUTTON = makePrefab();
const { groups, textdraws } = createCopyContent(BUTTON);
const CARD: IKnownPrefab = { ...makePrefab("p2", "Card"), document: { ...insertTextDraws(nest("x"), textdraws, groups)[0], name: "Card" } };
const SEEN: IKnownPrefab = { ...BUTTON, screen: { width: 1024, height: 768 }, background: { kind: EBackground.COLOR, color: 0x336699FF }, hoverColor: 0x00FF00FF, hidden: ["label"], locked: ["back"] };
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

  it("should say of what only the other has where that is", async () => {
    await importPrefabs([{ ...BUTTON, document: { ...BUTTON.document, textdraws: BUTTON.document.textdraws.slice(1) } }], "button.tdp");

    const asked = answer(EAnswer.FIRST);

    await importPrefabs([BUTTON], "the clipboard");

    expect(asked).toMatchObject([{ message: expect.stringContaining("1 TextDraw is only in the clipboard.") }]);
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

    expect(toasts.at(-1)?.description).toBe("Button is now as button.tdp has it.");
    expect(readPrefabs().get("p1")?.version).toBeGreaterThan(1000);
    await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.textdraws.find(({ part }) => part === "label")?.text).toBe("Older"));
  });

  it("should leave the one in its place on the screen and over the background it had, where the other says neither", async () => {
    await importPrefabs([BUTTON], "button.tdp");

    const { editor, ...rest } = toPrefabProject(BUTTON);
    const own = { screen: { width: 640, height: 480 }, background: { kind: EBackground.COLOR, color: 0x336699FF }, hoverColor: 0x00FF00FF };

    await writeProject("p1", { ...rest, editor: { ...editor, ...own, hidden: ["label"], sheet: "text \"Button\"" } }, 2000);
    answer(EAnswer.SECOND);
    await importPrefabs([OLDER], "button.tdp");
    await vi.waitFor(() => expect(label()).toBe("Older"));

    expect((await readProject("p1"))[1]?.project.editor).toMatchObject({ ...own, hidden: [], sheet: null });
  });

  it("should have the original open on the screen it was made on elsewhere, over what lay behind it there, with what was hidden and locked in it", async () => {
    await importPrefabText(serializePrefabs([SEEN]), "button.tdp");
    await switchProject("p1");

    expect(useViewStore.getState()).toMatchObject({ screen: SEEN.screen, background: SEEN.background, hoverColor: SEEN.hoverColor });
    expect(useDocumentStore.getState()).toMatchObject({ hidden: new Set(["label"]), locked: new Set(["back"]) });
  });

  it("should ask of one that differs in how it is looked at alone, and have the other so, whether it is open or not", async () => {
    const read = async (): Promise<unknown> => (await readProject("p1"))[1]?.project.editor;

    await importPrefabs([BUTTON], "button.tdp");

    const asked = answer(EAnswer.SECOND);

    const { background, hidden, hoverColor, locked, screen } = SEEN;

    await importPrefabs([SEEN], "button.tdp");
    expect(asked).toMatchObject([{ message: expect.stringContaining("how the editor shows") }]);
    expect(await read()).toMatchObject({ background, hidden, hoverColor, locked, screen });

    // One that says no screen, no background and no hover color is just as it is.
    await importPrefabs([{ ...BUTTON, hidden, locked }], "button.tdp");
    expect(asked).toHaveLength(1);

    const other = { ...SEEN, screen: { width: 1280, height: 720 }, background: { kind: EBackground.WHITE, color: 0x000000FF }, hoverColor: 0x0000FFFF, hidden: ["icon"], locked: [] };

    await switchProject("p1");
    await importPrefabs([other], "button.tdp");
    expect(useViewStore.getState()).toMatchObject({ screen: other.screen, background: other.background, hoverColor: other.hoverColor });
    expect(useDocumentStore.getState()).toMatchObject({ hidden: new Set(["icon"]), locked: new Set() });

    await goToTab("one");
    await importPrefabs([SEEN], "button.tdp");
    expect(findWork("p1")).toMatchObject({ view: { background, hoverColor, screen }, document: { hidden: new Set(hidden), locked: new Set(locked) } });

    await keepProjects();
    expect(await read()).toMatchObject({ background, hidden, hoverColor, locked, screen });
  });

  it("should be undone right after, for a prefab that is not open, with its text, all else it was kept with and the copies that followed", async () => {
    await importPrefabs([BUTTON], "button.tdp");

    const { editor, ...rest } = toPrefabProject(SEEN);
    const before = { ...rest, editor: { ...editor, camera: { x: 4, y: 5, zoom: 2 }, sheet: "// mine" } };

    useProjectStore.getState().keep((await writeProject("p1", before, 2000))[1]!, null);
    useDocumentStore.getState().change("Add Button", document => insertTextDraws(document, textdraws, groups)[0]);

    const copied = (): string | undefined => useDocumentStore.getState().history.present.state.textdraws.find(({ part }) => part === "label")?.text;

    answer(EAnswer.SECOND);
    await importPrefabs([OLDER], "button.tdp");
    await vi.waitFor(() => expect(copied()).toBe("Older"));

    const { version } = readPrefabs().get("p1")!;

    expect(toasts.at(-1)?.actionProps?.children).toBe("Undo");
    toasts.at(-1)?.actionProps?.onClick();
    await vi.waitFor(() => expect(copied()).toBe("Button"));

    const [, kept] = await readProject("p1");

    expect(kept?.project).toEqual({ ...before, editor: { ...before.editor, prefab: { ...before.editor.prefab, version: expect.any(Number), shaped: expect.any(Number) } } });
    expect(kept?.project.editor.prefab?.version).toBeGreaterThan(version);
    expect(listNewer(useDocumentStore.getState().history.present.state)).toEqual([]);
  });

  it("should be brought back beside the other where that was changed since, and in its place where that was deleted since", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    answer(EAnswer.SECOND);
    await importPrefabs([OLDER], "button.tdp");

    const [undo] = toasts.slice(-1);

    await vi.waitFor(() => expect(label()).toBe("Older"));
    await renamePrefab("p1", "Theirs");
    undo?.actionProps?.onClick();
    await vi.waitFor(() => expect([...readPrefabs().values()].map(({ document }) => document.name)).toEqual(["Button (recovered)", "Theirs"]));

    expect(label()).toBe("Older");
    expect(toasts.at(-1)?.description).toContain("It is among your prefabs.");

    await importPrefabs([BUTTON], "button.tdp");
    await vi.waitFor(() => expect(label()).toBe("Button"));

    const [last] = toasts.slice(-1);

    await deleteInTurn("p1");
    last?.actionProps?.onClick();
    await vi.waitFor(() => expect(label()).toBe("Older"));
  });

  it("should be undone right after as a step of the prefab where that is open on another tab", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    await switchProject("p1");
    await goToTab("one");
    answer(EAnswer.SECOND);
    await importPrefabs([{ ...OLDER, hidden: ["label"] }], "button.tdp");
    expect(findWork("p1")?.document.hidden).toEqual(new Set(["label"]));

    toasts.at(-1)?.actionProps?.onClick();
    await vi.waitFor(() => expect(findWork("p1")?.document.history.past).toHaveLength(2));
    await vi.waitFor(() => expect(label()).toBe("Button"));

    expect(findWork("p1")?.document.hidden).toEqual(new Set());
    expect(useProjectStore.getState().id).toBe("one");
  });

  it("should offer nothing that cannot be done in a browser that keeps nothing, where one that is open is undone on its tab", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    await switchProject("p1");
    answer(EAnswer.SECOND);
    closeDatabase();
    fake.refused = new DOMException("It is no longer there.", "NotAllowedError");
    await importPrefabs([OLDER], "button.tdp");

    const said = toasts.find(({ description }) => description === "Button is now as button.tdp has it.");

    expect(said?.actionProps?.children).toBe("Show");

    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "label")?.text).toBe("Button");
    fake.refused = null;
  });

  it("should have the guides it had where it came from, and be the same when it comes once more", async () => {
    const guided = { ...BUTTON, document: withGuides(BUTTON.document, [{ id: "g", axis: EAxis.X, position: 100 }]) };
    const text = serializePrefabs([guided]);

    await importPrefabText(text, "button.tdp");
    expect((await readProject("p1"))[1]?.project.editor.guides).toEqual([{ axis: EAxis.X, position: 100 }]);

    const asked = answer(EAnswer.ALTERNATIVE);

    await importPrefabText(text, "button.tdp");
    expect(asked).toEqual([]);

    // One that is kept beside it has them too.
    const [id] = await importPrefabs([{ ...OLDER, document: withGuides(OLDER.document, [{ id: "g", axis: EAxis.Y, position: 7 }]) }], "button.tdp");

    expect((await readProject(id!))[1]?.project.editor.guides).toEqual([{ axis: EAxis.Y, position: 7 }]);
  });

  it("should be held against what was just changed on one that is open, before the browser has kept that", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    await switchProject("p1");
    useDocumentStore.getState().change("Paint", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, color: 5 })) }));

    const asked = answer(EAnswer.FIRST);

    await importPrefabs([BUTTON], "button.tdp");

    expect(asked).toMatchObject([{ message: expect.stringContaining("3 TextDraws are in both and not the same") }]);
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

  it("should be in the version it came in where the prefab is open too, with its own corner, so that what is a copy of it is as it is", async () => {
    // Somebody moved a part of it and then all of it, and has a copy of that in a project.
    const moved = { ...BUTTON, version: 5000, shaped: 5000, origin: { x: BUTTON.origin.x + 7, y: BUTTON.origin.y }, document: { ...BUTTON.document, textdraws: BUTTON.document.textdraws.map(textdraw => shiftTextDraw(textdraw, { x: textdraw.id === "label" ? 12 : 7, y: 0 })) } };
    const theirs = createCopyContent(moved);
    const read = (): Partial<IKnownPrefab> => ({ version: readPrefabs().get("p1")?.version, origin: readPrefabs().get("p1")?.origin });

    await importPrefabs([BUTTON], "button.tdp");
    useDocumentStore.getState().change("Add Button", document => insertTextDraws(insertTextDraws(document, textdraws, groups)[0], theirs.textdraws, theirs.groups)[0]);
    showProject("p1", toPrefabProject(BUTTON));
    answer(EAnswer.SECOND);
    await importPrefabs([moved], "button.tdp");
    await vi.waitFor(() => expect(read()).toEqual({ version: 5000, origin: moved.origin }));
    await goToTab("one");

    const places = (): Array<number> => useDocumentStore.getState().history.present.state.textdraws.filter(({ part }) => part !== undefined).map(({ position }) => position.x);
    const [first, second] = [BUTTON, moved].map(({ document }) => document.textdraws.map(({ position }) => position.x)) as [Array<number>, Array<number>];

    // The one that was here stands where it did, with the part of it moved that was moved there. The one that came is left as it is.
    await vi.waitFor(() => expect(places()).toEqual([...second.map(x => x - 7), ...second]));
    expect(listNewer(useDocumentStore.getState().history.present.state)).toEqual([]);

    // It is the one before again once that is undone, in a later version, with the corner that had.
    await goToTab("p1");
    useDocumentStore.getState().undo();
    await keepProjects();
    await vi.waitFor(() => expect(read().origin).toEqual(BUTTON.origin));
    await vi.waitFor(() => expect(findWork("one")?.document.history.present.state.textdraws.filter(({ part }) => part !== undefined).slice(0, 3).map(({ position }) => position.x)).toEqual(first));
    expect(read().version).toBeGreaterThan(5000);
  });

  it("should have the copies that are here follow a part of it that was moved here alone, though the other was moved long before", async () => {
    const here = { ...revisePrefab(BUTTON, "label", { position: { x: 130, y: 104 } }), version: 4000, shaped: 4000 };
    const other = { ...revisePrefab(BUTTON, "label", { color: 5 }), version: 5000, shaped: 1000 };
    const copy = createCopyContent(here);

    await importPrefabs([here], "button.tdp");
    useDocumentStore.getState().change("Add Button", document => insertTextDraws(document, copy.textdraws, copy.groups)[0]);
    answer(EAnswer.SECOND);
    await importPrefabs([other], "button.tdp");

    await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.textdraws.find(({ part }) => part === "label")).toMatchObject({ color: 5, position: { x: 110 } }));
  });

  it("should be no step of the prefab where that is open and holds the same, and take the later version of the two with what is changed next", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    showProject("p1", toPrefabProject(BUTTON));

    const { history } = useDocumentStore.getState();

    expect(await importPrefabs([{ ...BUTTON, version: 9_000_000_000_000 }], "button.tdp")).toEqual(["p1"]);
    expect(useDocumentStore.getState().history).toBe(history);
    expect(toasts.at(-1)?.description).toBe("Button is among your prefabs already, just as button.tdp has it.");

    useDocumentStore.getState().change("Paint", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, color: 5 })) }));
    await keepProjects();
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.version).toBe(9_000_000_000_001));
  });

  it("should be left to the window that took the prefab over, whose tab only shows it here", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    showProject("p1", toPrefabProject(BUTTON));
    useProjectStore.setState({ away: EAway.TAKEN });

    const { history } = useDocumentStore.getState();

    answer(EAnswer.SECOND);

    expect(await importPrefabs([OLDER], "button.tdp")).toEqual([]);
    expect(useDocumentStore.getState().history).toBe(history);
    expect(toasts.at(-1)?.description).toBe("Button is open in another window. Change it there.");
  });

  it("should keep both under ids of their own, with what came along holding the one it came with", async () => {
    await importPrefabs([BUTTON], "button.tdp");
    answer(EAnswer.ALTERNATIVE);

    const [card, button] = await importPrefabs([CARD, OLDER], "cards.tdp");

    expect(card).toBe("p2");
    expect(button).not.toBe("p1");
    expect(label()).toBe("Button");
    expect(label(button)).toBe("Older");
    // They are told apart where one is picked.
    expect(readPrefabs().get(button!)?.document.name).toBe("Button 2");
    expect(toasts.at(-1)?.description).toBe("Card and Button 2 are among your prefabs.");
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
    expect(toasts.at(-1)?.description).toBe("No prefab was taken from x.tdp. There are no SATD prefabs in it, or a part of them is missing.");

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
