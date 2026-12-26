import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { openTabs, readOnTab, readTabNames } from "../../test/tabs.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { pinTab } from "../tabs/pin.helper.ts";
import { MOVE_TAB_COMMANDS } from "./move-tab.command.ts";



const [left, right] = MOVE_TAB_COMMANDS;

describe("the commands that put a tab elsewhere", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await openTabs("one", "two", "three");
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should put the one that is on a place further, and leave it on", () => {
    right?.run();

    expect(readTabNames()).toEqual(["two", "one", "three"]);
    expect(readOnTab()).toBe("one");

    left?.run();

    expect(readTabNames()).toEqual(["one", "two", "three"]);
  });

  it("should not be available at the end of the strip it goes to", () => {
    expect([left?.isAvailable(), right?.isAvailable()]).toEqual([false, true]);

    right?.run();
    right?.run();

    expect([left?.isAvailable(), right?.isAvailable()]).toEqual([true, false]);
  });

  it("should keep the pinned ones before all others", () => {
    pinTab("one", true);

    expect([left?.isAvailable(), right?.isAvailable()]).toEqual([false, false]);

    pinTab("one", false);
    pinTab("three", true);

    expect(readTabNames()).toEqual(["three", "one", "two"]);
    expect([left?.isAvailable(), right?.isAvailable()]).toEqual([false, true]);
  });
});
