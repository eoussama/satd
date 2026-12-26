import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { addToTab, openTabs, readTabNames } from "../../test/tabs.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { closeOthersCommand } from "./close-others.command.ts";
import { closeProjectCommand } from "./close-project.command.ts";
import { reopenProjectCommand } from "./reopen-project.command.ts";



describe("the commands that close projects and open them again", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await openTabs("one", "two", "three");
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should close the one that is on, and open it again", async () => {
    expect(reopenProjectCommand.isAvailable()).toBe(false);

    closeProjectCommand.run();
    await vi.waitFor(() => expect(readTabNames()).toEqual(["two", "three"]));

    expect(reopenProjectCommand.isAvailable()).toBe(true);

    reopenProjectCommand.run();
    await vi.waitFor(() => expect(readTabNames()).toEqual(["one", "two", "three"]));
  });

  it("should close the others", async () => {
    closeOthersCommand.run();
    await vi.waitFor(() => expect(readTabNames()).toEqual(["one"]));

    expect(closeOthersCommand.isAvailable()).toBe(false);
  });

  it("should have something to close for as long as anything is in the last one", async () => {
    closeOthersCommand.run();
    await vi.waitFor(() => expect(readTabNames()).toEqual(["one"]));

    expect(closeProjectCommand.isAvailable()).toBe(true);

    closeProjectCommand.run();
    await vi.waitFor(() => expect(readTabNames()).toEqual(["Untitled"]));

    expect(closeProjectCommand.isAvailable()).toBe(false);

    addToTab("a");

    expect(closeProjectCommand.isAvailable()).toBe(true);
  });

  it("should have shortcuts of their own, which no browser has for its own tabs", () => {
    expect(closeProjectCommand.shortcuts).toEqual(["alt+shift+w"]);
    expect(reopenProjectCommand.shortcuts).toEqual(["alt+shift+z"]);
    expect(closeOthersCommand.shortcuts).toEqual([]);
  });
});
