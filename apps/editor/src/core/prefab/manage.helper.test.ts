import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";

import { undoLabel } from "@satd/history";
import { createCopyContent } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { makePrefab } from "../../test/prefabs.ts";
import { openTabs, readTabNames } from "../../test/tabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EAway } from "../enums/away.enum.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { keepProjects, watchProject } from "../project/autosave.helper.ts";
import { duplicateProject, removeProject, switchProject } from "../project/manage.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readProject } from "../storage/projects.helper.ts";
import { closeTab } from "../tabs/closing.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { changeKeeping, findWork } from "../tabs/work.helper.ts";
import { readCopies } from "./copies.helper.ts";
import { importPrefabs } from "./import.helper.ts";
import { watchLibrary } from "./library.helper.ts";
import { removePrefab, renamePrefab } from "./manage.helper.ts";
import { readPrefabs } from "./known.helper.ts";



const BUTTON = makePrefab();

let fake: IFakeIndexedDb;
let toasts: ReadonlyArray<IAskedToast> = [];
let stops: ReadonlyArray<() => void> = [];

/**
 * @description
 * Read what the browser says of the prefab
 *
 * @returns What the lists would show of it, or null when it is not there
 */
async function kept(): Promise<string | undefined> {
  const [, project] = await readProject("p1");

  return project?.summary.name;
}

describe("what is done with a prefab from outside of its tab", () => {
  beforeEach(async () => {
    const recorded = recordToasts();

    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    vi.spyOn(useDialogStore.getState(), "ask").mockResolvedValue(EAnswer.CONFIRM);
    await openTabs("one", "two");
    ({ toasts } = recorded);
    stops = [recorded.stop, watchProject(0), watchLibrary()];
    await importPrefabs([BUTTON], "button.tdp");
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    stops.forEach(stop => stop());
    await keepProjects();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should give one that is not open another name, which is no other version of it", async () => {
    expect(await renamePrefab("p1", "  Push button ")).toBe(true);
    expect(await kept()).toBe("Push button");
    await vi.waitFor(() => expect(readPrefabs().get("p1")?.document.name).toBe("Push button"));

    expect(readPrefabs().get("p1")?.version).toBe(1000);
    expect(await renamePrefab("p1", " ")).toBe(false);
  });

  it("should give one that is open another name as a step of it, whether its tab is on or not", async () => {
    await switchProject("p1");
    await renamePrefab("p1", "First");

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Rename");

    await goToTab("one");
    await renamePrefab("p1", "Second");
    await goToTab("p1");

    expect(useDocumentStore.getState().history.present.state.name).toBe("Second");
    expect(readTabNames()).toEqual(["one", "two", "Second"]);
  });

  it("should leave one to the window that took it over, whether the tab that shows it here is on or not", async () => {
    await switchProject("p1");
    changeKeeping("p1", { away: EAway.TAKEN });

    expect(await renamePrefab("p1", "First")).toBe(false);

    await goToTab("one");
    changeKeeping("p1", { away: EAway.TAKEN });

    expect(await renamePrefab("p1", "Second")).toBe(false);
    expect(toasts.slice(-2).map(({ description }) => description)).toEqual(["Button is open in another window. Change it there.", "Button is open in another window. Change it there."]);
    expect(findWork("p1")?.document.history.present.state.name).toBe("Button");
  });

  it("should not delete one that another window took over, which would keep it again", async () => {
    await switchProject("p1");
    await goToTab("one");
    changeKeeping("p1", { away: EAway.TAKEN });
    await removePrefab("p1");

    expect(await kept()).toBe("Button");
    expect(readTabNames()).toContain("Button");
    expect(toasts.at(-1)?.description).toBe("Button is open in another window. Change it there.");
  });

  it("should say so where one cannot be deleted, as in a browser whose storage failed", async () => {
    closeDatabase();
    fake.refused = new DOMException("It is no longer there.", "NotAllowedError");
    await removePrefab("p1");
    fake.refused = null;

    expect(toasts.at(-1)?.description).toMatch(/^The prefab could not be deleted\. ./);
    expect(await kept()).toBe("Button");
  });

  it("should delete one, whose copies are plain groups until it is brought back", async () => {
    const { groups, textdraws } = createCopyContent(BUTTON);

    useDocumentStore.getState().change("Add", document => insertTextDraws(document, textdraws, groups)[0]);
    selectUnits([toGroupUnit("Button")]);
    expect(readCopies()).toHaveLength(1);

    const { history } = useDocumentStore.getState();

    await removePrefab("p1");

    expect(await kept()).toBeUndefined();
    expect(readCopies()).toEqual([]);
    expect(useDocumentStore.getState().history).toBe(history);
    expect(toasts.at(-1)?.description).toBe("Deleted Button. Its copies are plain groups.");

    toasts.at(-1)?.actionProps?.onClick();
    await vi.waitFor(() => expect(readPrefabs().has("p1")).toBe(true));

    expect(await kept()).toBe("Button");
    expect(readCopies()).toHaveLength(1);
    expect(readTabNames()).toEqual(["one", "two"]);
  });

  it("should leave one that is not to be deleted", async () => {
    vi.spyOn(useDialogStore.getState(), "ask").mockResolvedValue(EAnswer.CANCEL);
    await removePrefab("p1");

    expect(await kept()).toBe("Button");
  });

  it("should close the tab of one that is deleted, and open it again as that is undone", async () => {
    await switchProject("p1");
    await goToTab("one");
    await removePrefab("p1");

    expect(readTabNames()).toEqual(["one", "two"]);

    toasts.at(-1)?.actionProps?.onClick();
    await vi.waitFor(() => expect(readTabNames()).toEqual(["one", "two", "Button"]));
  });

  it("should not have one that was deleted open again as the tab that was closed last", async () => {
    await switchProject("p1");
    await closeTab("p1");
    await removePrefab("p1");

    expect(useTabsStore.getState().closed).toEqual([]);
  });

  it("should be duplicated and deleted from its own tab as a project is, and be a prefab all the same", async () => {
    await switchProject("p1");
    await duplicateProject();

    const { id } = useProjectStore.getState();

    await keepProjects();
    expect(id).toMatch(/^[\da-f]{12}$/);
    expect((await readProject(id))[1]?.summary).toMatchObject({ name: "Button copy", isPrefab: true });

    await removeProject();
    expect(readPrefabs().has(id)).toBe(false);
  });
});
