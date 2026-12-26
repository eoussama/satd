import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { openTabs, readOnTab } from "../../test/tabs.ts";
import { ECommand } from "../enums/command.enum.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { findCommand } from "./command.helper.ts";
import { GO_TO_PROJECT_COMMANDS } from "./go-to-project.command.ts";



describe("the commands that go to a tab by its place", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await openTabs("one", "two", "three");
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should go to the tab at the place, and to the last one", async () => {
    findCommand(ECommand.PROJECT_2)?.run();
    await vi.waitFor(() => expect(readOnTab()).toBe("two"));

    findCommand(ECommand.LAST_PROJECT)?.run();
    await vi.waitFor(() => expect(readOnTab()).toBe("three"));
  });

  it("should be available where there is a tab that is not on", async () => {
    expect(GO_TO_PROJECT_COMMANDS.map(command => command.isAvailable())).toEqual([false, true, true, false, false, false, false, false, true]);

    await openTabs("one");

    expect(GO_TO_PROJECT_COMMANDS.some(command => command.isAvailable())).toBe(false);
  });

  it("should have a digit each, with keys no browser goes to its own tabs with", () => {
    expect(GO_TO_PROJECT_COMMANDS.map(command => command.shortcuts[0])).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit => `alt+shift+${digit}`));
    expect(GO_TO_PROJECT_COMMANDS.map(command => command.title)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map(place => `Go to project ${place}`).concat("Go to the last project"));
  });
});
