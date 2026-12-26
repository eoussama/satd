import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTabsStore } from "../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { openTabs, readOnTab, readTabNames } from "../../test/tabs.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { restoreSession, startProject } from "../project/session.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { closeTab, reopenTab } from "./closing.helper.ts";
import { isPinned, moveTab, pinTab, readZone } from "./pin.helper.ts";
import { readTabs } from "./record.helper.ts";



/**
 * @description
 * Read which tabs are pinned
 *
 * @returns What their projects are called, from the first to the last
 */
function readPinned(): Array<string> {
  return useTabsStore.getState().tabs.filter(tab => tab.isPinned).map(tab => tab.name);
}

describe("pinned tabs", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await openTabs("one", "two", "three", "four");
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should stand before all others in the order they were pinned, and be the first of the others once unpinned", () => {
    pinTab("three", true);
    pinTab("two", true);

    expect(readTabNames()).toEqual(["three", "two", "one", "four"]);
    expect(readPinned()).toEqual(["three", "two"]);
    expect(readOnTab()).toBe("one");

    pinTab("three", false);

    expect(readTabNames()).toEqual(["two", "three", "one", "four"]);
    expect([isPinned("two"), isPinned("three"), isPinned()]).toEqual([true, false, false]);
  });

  it("should be moved among themselves alone, and the others behind them", () => {
    pinTab("one", true);
    pinTab("two", true);

    expect([readZone("one"), readZone("four")]).toEqual([[0, 1], [2, 3]]);

    moveTab("one", 3);
    expect(readTabNames()).toEqual(["two", "one", "three", "four"]);

    moveTab("four", 0);
    expect(readTabNames()).toEqual(["two", "one", "four", "three"]);
  });

  it("should be pinned after a reload, and come first in what the browser keeps of them, whatever that says", async () => {
    pinTab("four", true);

    await restoreSession();

    expect(readPinned()).toEqual(["four"]);
    expect(readTabNames()).toEqual(["four", "one", "two", "three"]);
    expect(readTabs().tabs.map(tab => tab.isPinned)).toEqual([true, false, false, false]);
  });

  it("should stay before one that is opened again in the place it had", async () => {
    await closeTab("one");
    pinTab("two", true);
    pinTab("three", true);
    await reopenTab();

    expect(readTabNames()).toEqual(["two", "three", "one", "four"]);
  });

  it("should not give their place to another project, empty as they are", async () => {
    startProject();
    pinTab(readOnTab(), true);
    startProject();

    expect(readTabNames()).toEqual(["Untitled", "one", "two", "three", "four", "Untitled 2"]);
  });
});
