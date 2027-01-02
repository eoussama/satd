import type { TPanel } from "../enums/panel.enum.ts";
import type { ISettings } from "../types/settings.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useHelpStore } from "../../state/help.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { SETTINGS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { readSettings, togglePanel, toSettingsRecord } from "../settings/settings.helper.ts";
import { readStorage, writeStorage } from "../storage/storage.helper.ts";
import { watchRoom } from "./room.helper.ts";



let stop: () => void;

/**
 * @description
 * List the panels that are open
 *
 * @returns The panels
 */
function open(): Array<string> {
  return Object.entries(useSettingsStore.getState().settings.panels).filter(([, { collapsed }]) => !collapsed).map(([panel]) => panel);
}

/**
 * @description
 * Toggle a panel, as its command does
 *
 * @param panel - The panel
 */
function toggle(panel: TPanel): void {
  useSettingsStore.getState().togglePanel(panel);
}

/**
 * @description
 * Read the settings as the browser keeps them
 *
 * @returns The settings
 */
function kept(): ISettings {
  return readStorage(SETTINGS_STORAGE_KEY, readSettings);
}

/**
 * @description
 * List the panels that are open in what the browser keeps
 *
 * @returns The panels
 */
function keptOpen(): Array<string> {
  return Object.entries(kept().panels).filter(([, { collapsed }]) => !collapsed).map(([panel]) => panel);
}

/**
 * @description
 * Keep settings as another window does, which this one is told of
 *
 * @param settings - The settings
 */
function keep(settings: ISettings): void {
  writeStorage(SETTINGS_STORAGE_KEY, toSettingsRecord(settings));
  useSettingsStore.getState().follow();
}

/**
 * @description
 * Begin with what the browser keeps, as a page that is loaded again does
 */
function reload(): void {
  useSettingsStore.setState({ settings: kept(), displaced: false });
}

/**
 * @description
 * Resize the window
 *
 * @param width - How wide it is now
 */
function resize(width: number): void {
  vi.stubGlobal("innerWidth", width);
  window.dispatchEvent(new Event("resize"));
}

describe("the room there is for the text", () => {
  beforeEach(() => {
    vi.stubGlobal("innerWidth", 1440);
    stop = watchRoom();
  });

  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
  });

  it("should be beside the side panel in a window that has it", () => {
    toggle(EPanel.SHEET);

    expect(open()).toEqual(["sheet", "side"]);

    resize(1024);

    expect(open()).toEqual(["sheet", "side"]);
  });

  it("should be the place of the side panel in a narrow window, which comes back as the text closes", () => {
    resize(800);
    toggle(EPanel.SHEET);

    expect(open()).toEqual(["sheet"]);

    toggle(EPanel.SHEET);

    expect(open()).toEqual(["side"]);
  });

  it("should be less while the help takes some of it, and as much again once that closes", () => {
    resize(1100);
    toggle(EPanel.SHEET);

    expect(open()).toEqual(["sheet", "side"]);

    useHelpStore.getState().open();

    expect(open()).toEqual(["sheet"]);

    useHelpStore.getState().close();

    expect(open()).toEqual(["sheet", "side"]);
  });

  it("should be given to the side panel where that is opened last", () => {
    resize(800);
    toggle(EPanel.SHEET);
    toggle(EPanel.SIDE);

    expect(open()).toEqual(["side"]);

    toggle(EPanel.SIDE);

    expect(open()).toEqual([]);
  });

  it("should be made as the window gets narrower, and given back as it gets wider", () => {
    toggle(EPanel.SHEET);
    resize(800);

    expect(open()).toEqual(["sheet"]);

    resize(1440);

    expect(open()).toEqual(["sheet", "side"]);
  });

  it("should leave the side panel closed where the user closed it", () => {
    toggle(EPanel.SIDE);
    resize(800);
    toggle(EPanel.SHEET);
    toggle(EPanel.SHEET);

    expect(open()).toEqual([]);

    toggle(EPanel.SHEET);
    resize(1440);

    expect(open()).toEqual(["sheet"]);
  });

  it("should be made for a text that was left open in a wider window", () => {
    toggle(EPanel.SHEET);
    stop();
    vi.stubGlobal("innerWidth", 800);
    stop = watchRoom();

    expect(open()).toEqual(["sheet"]);
  });

  it("should bring the side panel back as well once the page was loaded again, where it did not since nothing told it from one the user closed", () => {
    resize(800);
    toggle(EPanel.SHEET);
    stop();
    reload();
    stop = watchRoom();

    expect(open()).toEqual(["sheet"]);

    toggle(EPanel.SHEET);

    expect(open()).toEqual(["side"]);
  });

  it("should bring it back as the editor opens in a window with the room", () => {
    resize(800);
    toggle(EPanel.SHEET);
    stop();
    reload();
    vi.stubGlobal("innerWidth", 1440);
    stop = watchRoom();

    expect(open()).toEqual(["sheet", "side"]);
  });

  it("should be made in this window alone, whose side panel still gives way as another window changes something, and is closed once it is closed there", () => {
    resize(800);
    toggle(EPanel.SHEET);

    expect(keptOpen()).toEqual(["sheet", "side"]);

    // Another window, which has the room, turns the rulers off.
    keep({ ...kept(), view: { ...DEFAULT_SETTINGS.view, rulers: false } });

    expect(open()).toEqual(["sheet"]);
    expect(keptOpen()).toEqual(["sheet", "side"]);
    expect(useSettingsStore.getState().settings.view.rulers).toBe(false);

    keep(togglePanel(kept(), EPanel.SIDE));
    toggle(EPanel.SHEET);

    expect(open()).toEqual([]);
  });

  it("should be left to the text where another window opens the side panel beside it, or a file of settings does, and be there for both where there is enough", () => {
    toggle(EPanel.SIDE);
    toggle(EPanel.SHEET);
    resize(800);
    keep(togglePanel(kept(), EPanel.SIDE));

    expect(open()).toEqual(["sheet"]);
    expect(keptOpen()).toEqual(["sheet", "side"]);

    toggle(EPanel.SHEET);

    expect(open()).toEqual(["side"]);

    toggle(EPanel.SIDE);
    useSettingsStore.getState().replace(togglePanel(DEFAULT_SETTINGS, EPanel.SHEET));

    expect(open()).toEqual(["sheet"]);

    toggle(EPanel.SHEET);
    toggle(EPanel.SIDE);
    toggle(EPanel.SHEET);
    resize(1440);
    keep(togglePanel(kept(), EPanel.SIDE));

    expect(open()).toEqual(["sheet", "side"]);
  });
});
