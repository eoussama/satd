import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { openTabs, readOnTab } from "../../test/tabs.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { STEP_PROJECT_COMMANDS } from "./step-project.command.ts";



const [next, previous] = STEP_PROJECT_COMMANDS;

describe("the commands that go to the tab beside the one that is on", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await openTabs("one", "two", "three");
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should go to the next one and to the one before, and around at the ends", async () => {
    next?.run();
    await vi.waitFor(() => expect(readOnTab()).toBe("two"));

    previous?.run();
    await vi.waitFor(() => expect(readOnTab()).toBe("one"));

    previous?.run();
    await vi.waitFor(() => expect(readOnTab()).toBe("three"));
  });

  it("should only be available while several projects are open", async () => {
    expect(STEP_PROJECT_COMMANDS.map(command => command.isAvailable())).toEqual([true, true]);

    await openTabs("one");

    expect(STEP_PROJECT_COMMANDS.map(command => command.isAvailable())).toEqual([false, false]);
  });

  it("should have shortcuts no browser goes through its own tabs with, which run while another window has the project", () => {
    expect(STEP_PROJECT_COMMANDS.flatMap(command => command.shortcuts)).toEqual(["alt+shift+arrowright", "alt+shift+arrowleft"]);
    expect(STEP_PROJECT_COMMANDS.every(command => command.whileAway === true && command.repeats && !command.whileTyping)).toBe(true);
  });
});
