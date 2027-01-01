import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IKnownPrefab } from "../types/prefab.type.ts";

import { undoLabel } from "@satd/history";
import { createCopyContent } from "@satd/prefab";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { FakeFileHandle } from "../../test/file.ts";
import { nest } from "../../test/groups.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { openTabs } from "../../test/tabs.ts";
import { DATABASE_NAME, PROJECTS_STORE } from "../consts/storage.const.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { EAway } from "../enums/away.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { getSelectedUnits, selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { keepProjects, watchProject } from "../project/autosave.helper.ts";
import { saveProjectFile } from "../project/file.helper.ts";
import { lookAtStorage, watchStorage } from "../project/loss.helper.ts";
import { createProject } from "../project/project.helper.ts";
import { showProject } from "../project/session.helper.ts";
import { isFileBehind } from "../project/snapshot.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { deleteProject, readProject, writeProject } from "../storage/projects.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { parsePrefabs } from "./file.helper.ts";
import { listNewer } from "./follow.helper.ts";
import { toPrefab, toPrefabProject, watchLibrary } from "./library.helper.ts";
import { readPrefabs } from "./known.helper.ts";



const BUTTON = makePrefab("p1", "Button");
const { groups: GROUPS, textdraws: PARTS } = createCopyContent(BUTTON);
const CARD: IKnownPrefab = { ...makePrefab("p2", "Card"), document: { ...insertTextDraws(nest("x"), PARTS, GROUPS)[0], name: "Card" } };

let fake: IFakeIndexedDb;
let stops: ReadonlyArray<() => void> = [];

/**
 * @description
 * Have the browser keep a prefab, as whatever writes one does
 *
 * @param prefab - The prefab
 * @returns A promise that settles once the browser has it
 */
async function keep(prefab: IKnownPrefab): Promise<void> {
  const [, summary] = await writeProject(prefab.id, toPrefabProject(prefab), Date.now());

  useProjectStore.getState().keep(summary!, null);
}

/**
 * @description
 * Put a copy of the button into the project that is on
 */
function putButton(): void {
  useDocumentStore.getState().change("Add Button", document => insertTextDraws(document, PARTS, GROUPS)[0]);
}

/**
 * @description
 * Give the label of the prefab that is on another text, and have the browser keep it
 *
 * @param text - The text
 * @returns A promise that settles once the browser has it
 */
async function say(text: string): Promise<void> {
  useDocumentStore.getState().change("Set text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === "label" ? { ...textdraw, text } : textdraw) }));
  await keepProjects();
}

/**
 * @description
 * Read what the labels in a project that is open say
 *
 * @param id - The id of the project
 * @returns The texts
 */
function labels(id: string): Array<string> {
  return findWork(id)!.document.history.present.state.textdraws.filter(({ part }) => part?.includes("label")).map(({ text }) => text);
}

describe("the prefabs of the browser", () => {
  beforeEach(async () => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    await openTabs("one", "two");
    stops = [watchProject(0), watchLibrary()];
    await keep(BUTTON);
    await vi.waitFor(() => expect(readPrefabs().has("p1")).toBe(true));
  });

  afterEach(async () => {
    stops.forEach(stop => stop());
    await keepProjects();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be known from what the browser keeps, and forgotten with it", async () => {
    expect(readPrefabs().get("p1")).toEqual(BUTTON);

    await deleteProject("p1");
    useProjectStore.getState().forget("p1");

    expect(readPrefabs().size).toBe(0);
  });

  it("should tell which cannot be read, and leave it where it is", async () => {
    useProjectStore.getState().list([...useProjectStore.getState().projects, { id: "p9", name: "Odd", count: 1, updatedAt: 1, isPrefab: true }]);
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set("p9", { version: 1, id: "p9", name: "Odd", count: 1, updatedAt: 1, isPrefab: true, project: "{" });
    useProjectStore.getState().list(useProjectStore.getState().projects.map(project => ({ ...project })));

    await vi.waitFor(() => expect([...usePrefabStore.getState().unread]).toEqual(["p9"]));
  });

  it("should be the same through the project each is kept as, and no project that is none", () => {
    expect(toPrefab("p1", toPrefabProject(BUTTON))).toEqual(BUTTON);
    expect(toPrefab("one", createProject(nest("a")))).toBeNull();
  });

  it("should be followed at once by their copies in every project that is open, as one step of each", async () => {
    putButton();
    await goToTab("two");
    putButton();
    showProject("p1", toPrefabProject(BUTTON));
    await say("Press");
    await vi.waitFor(() => expect(labels("one")).toEqual(["Press"]));

    expect(labels("two")).toEqual(["Press"]);

    await say("Push");
    await vi.waitFor(() => expect(labels("two")).toEqual(["Push"]));
    await goToTab("one");

    expect(labels("one")).toEqual(["Push"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Update Button");

    // The two came one after the other with nothing done in between.
    useDocumentStore.getState().undo();

    expect(labels("one")).toEqual(["Button"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Add Button");
  });

  it("should be followed once a drag on the canvas is over, which goes on as it was", async () => {
    putButton();
    useDocumentStore.getState().beginGesture("Move");
    useDocumentStore.getState().updateGesture(document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "back" ? { ...textdraw, color: 5 } : textdraw) }));
    await keep(revisePrefab(BUTTON, "label", { text: "Press" }));
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.version).toBe(2000));
    await new Promise(resolve => setTimeout(resolve, 5));

    expect(useDocumentStore.getState().history.gesture).not.toBeNull();
    expect(labels("one")).toEqual(["Button"]);

    useDocumentStore.getState().commitGesture();
    await vi.waitFor(() => expect(labels("one")).toEqual(["Press"]));

    useDocumentStore.getState().undo();

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");
  });

  it("should not be followed here in a project that another window has, which does that itself", async () => {
    putButton();
    await keepProjects();
    useProjectStore.setState({ away: EAway.ELSEWHERE });

    const { history } = useDocumentStore.getState();

    await keep(revisePrefab(BUTTON, "label", { text: "Press" }));
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.version).toBe(2000));
    await new Promise(resolve => setTimeout(resolve, 5));

    expect(useDocumentStore.getState().history).toBe(history);
  });

  it("should stay selected and locked in a project whose tab is not on, with what comes into them", async () => {
    putButton();
    selectUnits([toGroupUnit("Button")]);
    useDocumentStore.getState().setLocked(useDocumentStore.getState().selection, true);
    showProject("p1", toPrefabProject(BUTTON));
    useDocumentStore.getState().change("Add", document => ({ ...document, textdraws: [...document.textdraws, { ...document.textdraws[0]!, id: "badge", name: "badge", group: null }] }));
    await keepProjects();
    await vi.waitFor(() => expect(findWork("one")?.document.history.present.state.textdraws.some(({ part }) => part === "badge")).toBe(true));

    expect(findWork("one")?.document.selection).toHaveLength(4);
    expect([...findWork("one")!.document.locked]).toEqual(["back", "label", "icon", "badge"]);

    await goToTab("one");

    expect(getSelectedUnits()).toEqual([toGroupUnit("Button")]);
  });

  it("should leave a copy alone that was left behind, and say that there is something newer", async () => {
    putButton();
    showProject("p1", toPrefabProject(BUTTON));
    await say("Press");
    await goToTab("one");
    await vi.waitFor(() => expect(labels("one")).toEqual(["Press"]));
    useDocumentStore.getState().undo();
    await goToTab("p1");
    await say("Push");
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.document.textdraws.some(({ text }) => text === "Push")).toBe(true));
    await goToTab("one");

    expect(labels("one")).toEqual(["Button"]);
    expect(listNewer(useDocumentStore.getState().history.present.state).map(({ id }) => id)).toEqual(["p1"]);
  });

  it("should be followed by copies that are as they were, in whatever version those came", async () => {
    putButton();
    useDocumentStore.getState().change("Bring", document => ({ ...document, groups: document.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, version: 700 } }) }));

    expect(listNewer(useDocumentStore.getState().history.present.state)).toEqual([]);

    await keep(revisePrefab(BUTTON, "label", { text: "Press" }));
    await vi.waitFor(() => expect(labels("one")).toEqual(["Press"]));
  });

  it("should be no step of a project where they are in another version and nothing else", async () => {
    putButton();

    const { history } = useDocumentStore.getState();

    await keep({ ...BUTTON, version: 3000, shaped: 3000 });
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.version).toBe(3000));
    await new Promise(resolve => setTimeout(resolve, 5));

    expect(useDocumentStore.getState().history).toBe(history);
    expect(listNewer(history.present.state)).toEqual([]);

    // The copy is as the one before, and goes along with the next.
    await keep(revisePrefab({ ...BUTTON, version: 3000 }, "label", { text: "Press" }));
    await vi.waitFor(() => expect(labels("one")).toEqual(["Press"]));
  });

  it("should not have a copy say that it is behind once they were changed and changed back", async () => {
    putButton();
    showProject("p1", toPrefabProject(BUTTON));
    await goToTab("one");
    await goToTab("p1");
    await say("Press");
    await vi.waitFor(() => expect(labels("one")).toEqual(["Press"]));
    await goToTab("one");
    useDocumentStore.getState().undo();

    expect(listNewer(useDocumentStore.getState().history.present.state)).toHaveLength(1);

    await goToTab("p1");
    await say("Button");
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.document.textdraws.some(({ text }) => text === "Press")).toBe(false));
    await goToTab("one");

    expect(listNewer(useDocumentStore.getState().history.present.state)).toEqual([]);
  });

  it("should be another version only where a copy has something to follow", async () => {
    showProject("p1", toPrefabProject(BUTTON));
    useDocumentStore.getState().change("Rename", document => ({ ...document, name: "Push button" }));
    await keepProjects();
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.document.name).toBe("Push button"));

    expect(readPrefabs().get("p1")?.version).toBe(BUTTON.version);

    await say("Press");

    expect(useProjectStore.getState().prefab?.version).toBeGreaterThan(BUTTON.version);
    expect((await readProject("p1"))[1]?.project.editor.prefab).toEqual(useProjectStore.getState().prefab);
  });

  it("should be saved to a file in the very version the browser keeps, though the file is asked for right after a change", async () => {
    const file = new FakeFileHandle("Button.tdp");

    vi.stubGlobal("showOpenFilePicker", vi.fn());
    vi.stubGlobal("showSaveFilePicker", async () => file);
    showProject("p1", toPrefabProject(BUTTON));
    useDocumentStore.getState().change("Paint", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, color: 5 })) }));

    expect(await saveProjectFile()).toBe(true);
    await new Promise(resolve => setTimeout(resolve, 5));
    await keepProjects();

    const [, filed] = parsePrefabs(file.text);

    expect(filed?.[0]?.document.textdraws[0]?.color).toBe(5);
    expect(filed?.[0]?.version).toBeGreaterThan(BUTTON.version);
    expect(filed?.[0]?.version).toBe((await readProject("p1"))[1]?.project.editor.prefab?.version);
    expect(isFileBehind()).toBe(false);
  });

  it("should be followed in the prefabs that hold one, and so in their copies, whether those are open or not", async () => {
    await keep(CARD);
    await vi.waitFor(() => expect(readPrefabs().has("p2")).toBe(true));

    const { groups, textdraws } = createCopyContent(CARD);

    useDocumentStore.getState().change("Add Card", document => insertTextDraws(document, textdraws, groups)[0]);
    showProject("p1", toPrefabProject(BUTTON));
    await say("Press");
    await vi.waitFor(() => expect(labels("one")).toEqual(["Press"]));

    expect((await readProject("p2"))[1]?.project.document.textdraws.find(({ name }) => name === "label")?.text).toBe("Press");
    expect(findWork("p2")).toBeNull();
  });

  it("should be locked and hidden with what comes into them in a prefab that holds one and is not open", async () => {
    const project = toPrefabProject(CARD);
    const inside = project.document.textdraws.filter(({ part }) => part !== undefined).map(({ id }) => id);
    const [, summary] = await writeProject("p2", { ...project, editor: { ...project.editor, hidden: inside.slice(1), locked: inside } }, Date.now());

    useProjectStore.getState().keep(summary!, null);
    await vi.waitFor(() => expect(readPrefabs().has("p2")).toBe(true));
    showProject("p1", toPrefabProject(BUTTON));
    useDocumentStore.getState().change("Add", document => ({ ...document, textdraws: [...document.textdraws, { ...document.textdraws[0]!, id: "badge", name: "badge", group: null }] }));
    await keepProjects();
    await vi.waitFor(async () => expect((await readProject("p2"))[1]?.project.document.textdraws.some(({ part }) => part === "badge")).toBe(true));

    expect((await readProject("p2"))[1]?.project.editor).toMatchObject({ hidden: inside.slice(1), locked: [...inside, "badge"] });
  });

  it("should be kept again after the storage was cleared, open or not, with the screen each is laid out at", async () => {
    const seen = { ...BUTTON, screen: { width: 1024, height: 768 } };

    await keep(seen);
    await vi.waitFor(() => expect(readPrefabs().get("p1")).toEqual(seen));
    fake.clear();
    await lookAtStorage();

    expect((await readProject("p1"))[1]?.project).toMatchObject({ document: { name: "Button" }, editor: { screen: seen.screen } });
    await vi.waitFor(() => expect(readPrefabs().get("p1")).toEqual(seen));
  });

  describe("in a storage that is cleared bit by bit", () => {
    const names = (): Array<string> => Array.from(fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.keys() ?? []).map(String).toSorted();

    beforeEach(() => {
      stops = [...stops, watchStorage()];
    });

    it("should be kept again though it was cleared once more as that was done", async () => {
      fake.onWrite = () => {
        fake.onWrite = null;
        fake.clear();
      };
      fake.clear();

      await vi.waitFor(() => expect(names()).toEqual(["one", "p1"]));
      expect(readPrefabs().get("p1")).toEqual(BUTTON);
    });

    it("should be kept again though a project that is open was kept there before anyone looked, and not be taken for one another window deleted", async () => {
      vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
      fake.clear();
      putButton();
      await keepProjects();
      expect(names()).toEqual(["one"]);

      vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
      window.dispatchEvent(new Event("focus"));

      await vi.waitFor(() => expect(names()).toContain("p1"));
      expect(readPrefabs().get("p1")).toEqual(BUTTON);
      vi.restoreAllMocks();
    });

    it("should have the browser said to keep a project that was changed meanwhile, which it does", async () => {
      putButton();

      const keeping = keepProjects();

      fake.clear();
      await keeping;
      await lookAtStorage();
      await keepProjects();

      expect(names()).toEqual(expect.arrayContaining(["one", "p1"]));
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.SAVED, failure: null });
      expect((await readProject("one"))[1]?.project.document.groups).toHaveLength(2);
    });
  });
});
