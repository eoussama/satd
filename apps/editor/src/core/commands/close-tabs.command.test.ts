import type { ICommand } from "../types/command.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { openTabs, readTabNames } from "../../test/tabs.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { pinTab } from "../tabs/pin.helper.ts";
import { CLOSE_TABS_COMMANDS } from "./close-tabs.command.ts";



const [closeOthersCommand, closeLeftCommand, closeRightCommand, closeSavedCommand] = CLOSE_TABS_COMMANDS as [ICommand, ICommand, ICommand, ICommand];

describe("the commands that close several tabs", () => {
  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await openTabs("one", "two", "three");
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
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

  it("should have nothing to close beside pinned ones", async () => {
    pinTab("two", true);
    pinTab("three", true);

    expect([closeOthersCommand.isAvailable(), closeLeftCommand.isAvailable()]).toEqual([false, false]);

    await goToTab("three");

    expect([closeOthersCommand.isAvailable(), closeLeftCommand.isAvailable(), closeRightCommand.isAvailable()]).toEqual([true, false, true]);
  });

  it("should have no shortcuts, which the user can give them", () => {
    expect(CLOSE_TABS_COMMANDS.flatMap(command => command.shortcuts)).toEqual([]);
  });
});
