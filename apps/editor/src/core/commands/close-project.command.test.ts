import type { ICommand } from "../types/command.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { addToTab, openTabs, readTabNames } from "../../test/tabs.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { pinTab } from "../tabs/pin.helper.ts";
import { closeProjectCommand } from "./close-project.command.ts";
import { CLOSE_TABS_COMMANDS } from "./close-tabs.command.ts";
import { reopenProjectCommand } from "./reopen-project.command.ts";



const [closeOthersCommand, closeLeftCommand, closeRightCommand, closeSavedCommand] = CLOSE_TABS_COMMANDS as [ICommand, ICommand, ICommand, ICommand];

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

  it("should close those to the left and those to the right of the one that is on", async () => {
    expect([closeLeftCommand.isAvailable(), closeRightCommand.isAvailable()]).toEqual([false, true]);

    await goToTab("two");
    closeLeftCommand.run();
    await vi.waitFor(() => expect(readTabNames()).toEqual(["two", "three"]));
    closeRightCommand.run();
    await vi.waitFor(() => expect(readTabNames()).toEqual(["two"]));

    expect([closeLeftCommand.isAvailable(), closeRightCommand.isAvailable()]).toEqual([false, false]);
  });

  it("should close all that lose nothing by it, the one that is on among them", async () => {
    pinTab("two", true);
    closeSavedCommand.run();
    await vi.waitFor(() => expect(readTabNames()).toEqual(["two"]));

    expect(closeSavedCommand.isAvailable()).toBe(false);
  });

  it("should have nothing to close beside pinned ones, nor a pinned one", async () => {
    pinTab("two", true);
    pinTab("three", true);

    expect([closeOthersCommand.isAvailable(), closeLeftCommand.isAvailable(), closeProjectCommand.isAvailable()]).toEqual([false, false, true]);

    await goToTab("three");

    expect([closeOthersCommand.isAvailable(), closeRightCommand.isAvailable(), closeProjectCommand.isAvailable()]).toEqual([true, true, false]);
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
    expect(CLOSE_TABS_COMMANDS.flatMap(command => command.shortcuts)).toEqual([]);
  });
});
