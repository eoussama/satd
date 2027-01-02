import type { ITab } from "../types/tab.type.ts";

import { describe, expect, it } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { createProjectFile } from "../../test/file.ts";
import { PROJECT_STORAGE_KEY, TABS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { renameDocument } from "../document/document.helper.ts";
import { EAway } from "../enums/away.enum.ts";
import { keepTabs, parseTabs, readTabs } from "./record.helper.ts";
import { takeWork } from "./work.helper.ts";



const UNREAD: ITab = { id: "two", name: "Menu", work: null, isAway: true, isBehind: true, isNew: false, isPinned: false };

/**
 * @description
 * Read what is kept of the tabs, as it is
 *
 * @param storage - Where it is kept
 * @returns What is kept
 */
function read(storage: Storage): unknown {
  return JSON.parse(storage.getItem(TABS_STORAGE_KEY) ?? "null");
}

describe("what the browser keeps of the tabs", () => {
  it("should be each tab in its order, which of them is on and those that were closed, for the window and for the next one", () => {
    const { id } = useProjectStore.getState();

    useDocumentStore.getState().change("Rename", document => renameDocument(document, "Hud"));
    useTabsStore.getState().arrange([UNREAD, ...useTabsStore.getState().tabs]);
    useTabsStore.getState().shelve([{ id: "three", name: "Radar", index: 1, work: takeWork(), keptAt: 5 }]);
    keepTabs();

    const record = {
      tabs: [{ id: "two", name: "Menu", isAway: true, isBehind: true, isNew: false, isPinned: false }, { id, name: "Hud", isAway: false, isBehind: false, isNew: true, isPinned: false }],
      closed: [{ id: "three", name: "Radar", index: 1 }],
    };

    expect(read(localStorage)).toEqual(record);
    expect(read(sessionStorage)).toEqual(record);
    expect(localStorage.getItem(PROJECT_STORAGE_KEY)).toBe(JSON.stringify(id));
    expect(sessionStorage.getItem(PROJECT_STORAGE_KEY)).toBe(JSON.stringify(id));
  });

  it("should say of a project the window has read what it is by now, and not what it was before", () => {
    const work = takeWork();
    const file = createProjectFile({ mark: { ...createProjectFile().mark, document: { ...work.document.history.present.state, name: "Menu" } } });

    useTabsStore.getState().arrange([...useTabsStore.getState().tabs, { ...UNREAD, isAway: false, isBehind: false, work: { ...work, project: { ...work.project, away: EAway.TAKEN, file } } }]);
    useProjectStore.getState().list([{ id: "two", name: "Menu", count: 0, updatedAt: 1 }]);
    keepTabs();

    expect(readTabs().tabs[1]).toEqual({ id: "two", name: "Untitled", isAway: true, isBehind: true, isNew: false, isPinned: false });
  });

  it("should be the window's own, and that of the one used last for a window that has none", () => {
    expect(readTabs()).toEqual({ tabs: [], closed: [] });

    localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify({ tabs: [{ id: "a", name: "A" }], closed: [] }));

    expect(readTabs().tabs.map(tab => tab.id)).toEqual(["a"]);

    sessionStorage.setItem(TABS_STORAGE_KEY, JSON.stringify({ tabs: [{ id: "b", name: "B" }], closed: [] }));

    expect(readTabs().tabs.map(tab => tab.id)).toEqual(["b"]);
  });

  it("should leave out whatever is no tab, and a second tab of one project", () => {
    expect(parseTabs("tabs")).toBeNull();
    expect(parseTabs({ tabs: "none", closed: null })).toEqual({ tabs: [], closed: [] });
    expect(parseTabs({
      tabs: [{ id: "a", name: "A", isAway: "yes" }, { id: "", name: "B" }, { id: "c" }, null, { id: "a", name: "A again" }, { id: "d", name: "D", isNew: true }],
      closed: [{ id: "e", name: "E", index: -4 }, { id: "f", name: "F", index: "1" }],
    })).toEqual({
      tabs: [{ id: "a", name: "A", isAway: false, isBehind: false, isNew: false, isPinned: false }, { id: "d", name: "D", isAway: false, isBehind: false, isNew: true, isPinned: false }],
      closed: [{ id: "e", name: "E", index: 0 }],
    });
  });
});
