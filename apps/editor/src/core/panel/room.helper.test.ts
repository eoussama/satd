import type { TPanel } from "../enums/panel.enum.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { readSettings, toSettingsRecord } from "../settings/settings.helper.ts";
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
    useSettingsStore.setState({ settings: readSettings(toSettingsRecord(useSettingsStore.getState().settings)) });
    stop = watchRoom();

    expect(open()).toEqual(["sheet"]);

    toggle(EPanel.SHEET);

    expect(open()).toEqual(["side"]);
  });

  it("should bring it back as the editor opens in a window with the room", () => {
    resize(800);
    toggle(EPanel.SHEET);
    stop();
    vi.stubGlobal("innerWidth", 1440);
    stop = watchRoom();

    expect(open()).toEqual(["sheet", "side"]);
  });
});
