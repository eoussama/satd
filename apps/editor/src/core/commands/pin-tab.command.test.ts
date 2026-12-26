import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { openTabs, readTabNames } from "../../test/tabs.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { pinTabCommand } from "./pin-tab.command.ts";



describe("the command that pins a tab", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await openTabs("one", "two", "three");
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should pin the one that is on, which goes before the others, and unpin it again, and say which it is", async () => {
    await goToTab("three");

    expect(pinTabCommand.isActive?.()).toBe(false);

    pinTabCommand.run();

    expect(pinTabCommand.isActive?.()).toBe(true);
    expect(readTabNames()).toEqual(["three", "one", "two"]);

    pinTabCommand.run();

    expect(pinTabCommand.isActive?.()).toBe(false);
    expect(readTabNames()).toEqual(["three", "one", "two"]);
  });
});
