import type { TPanel } from "../enums/panel.enum.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { EPanel } from "../enums/panel.enum.ts";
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

  it("should be beside the other panels in a window that has it", () => {
    toggle(EPanel.SHEET);

    expect(open()).toEqual(["layers", "sheet", "properties"]);
  });

  it("should be the place of the layers in a narrow window, which come back as it closes", () => {
    resize(1024);
    toggle(EPanel.SHEET);

    expect(open()).toEqual(["sheet", "properties"]);

    toggle(EPanel.SHEET);

    expect(open()).toEqual(["layers", "properties"]);
  });

  it("should be the place of the properties too in a window that is narrower still", () => {
    resize(800);
    toggle(EPanel.SHEET);

    expect(open()).toEqual(["sheet"]);
  });

  it("should be given to the panel that is opened last where there is none for both", () => {
    resize(1024);
    toggle(EPanel.SHEET);
    toggle(EPanel.LAYERS);

    expect(open()).toEqual(["layers", "properties"]);
  });

  it("should be made as the window gets narrower, and given back as it gets wider", () => {
    toggle(EPanel.SHEET);
    resize(1024);

    expect(open()).toEqual(["sheet", "properties"]);

    resize(1440);

    expect(open()).toEqual(["layers", "sheet", "properties"]);
  });

  it("should leave a panel closed that the user closed", () => {
    toggle(EPanel.LAYERS);
    resize(1024);
    toggle(EPanel.SHEET);
    toggle(EPanel.SHEET);

    expect(open()).toEqual(["properties"]);
  });

  it("should be made for a text that was left open in a wider window", () => {
    toggle(EPanel.SHEET);
    stop();
    vi.stubGlobal("innerWidth", 1024);
    stop = watchRoom();

    expect(open()).toEqual(["sheet", "properties"]);
  });
});
