import type { ISheetTyping } from "../types/sheet.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { editNest } from "../../test/groups.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { giveName } from "../document/rename.helper.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { giveGroupName } from "../group/change.helper.ts";
import { findChange } from "./diff.helper.ts";
import { settleSheet, typeSheet, watchSheet } from "./sync.helper.ts";



let stop: () => void = () => {};

/**
 * @description
 * Read the text, once it says the document
 *
 * @returns The text
 */
function text(): string {
  settleSheet();

  return useSheetStore.getState().said?.reading.source ?? "";
}

/**
 * @description
 * Type something in the text in place of something it has
 *
 * @param before - What is replaced
 * @param after - What stands there then
 * @param how - How it is typed, letter by letter unless given
 */
function type(before: string, after: string, how: Partial<ISheetTyping> = {}): void {
  const source = text().replace(before, () => after);
  const change = findChange(text(), source)!;
  const caret = change.start + change.text.length;

  typeSheet(source, change, { key: null, joins: true, from: caret, to: caret, ...how });
}

/**
 * @description
 * List what is in the document
 *
 * @returns The id and the name of each TextDraw and each group
 */
function members(): Array<string> {
  const { groups, textdraws } = useDocumentStore.getState().history.present.state;

  return [...textdraws, ...groups].map(({ id, name }) => `${id} ${name}`);
}

describe("the ids of a prefab, by which its copies know what is in it", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    editNest("back", { Card: ["label"] });
    useProjectStore.setState({ prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } });
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    stop = watchSheet();
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it("should stay as something is renamed on the canvas side", () => {
    giveName("label", "title");
    giveGroupName("Card", "Panel");

    expect(members()).toEqual(["back back", "label title", "Card Panel"]);
    expect(text()).toContain("id: \"label\"");
  });

  it("should stay as a name is typed over in the text, letter by letter, which says the id beside it from then on", () => {
    type("label {", "labe {");
    vi.advanceTimersByTime(SHEET_PAUSE);
    type("labe {", "lab {");
    vi.advanceTimersByTime(SHEET_PAUSE);
    type("lab {", "title {");
    vi.advanceTimersByTime(SHEET_PAUSE);

    expect(members()).toEqual(["back back", "label title", "Card Card"]);
    expect(text()).toContain("id: \"label\"");
    expect(useDocumentStore.getState().selection).toEqual(["label"]);

    // Each of the three was a step of its own, with the pause between them.
    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();

    expect(members()).toEqual(["back back", "label label", "Card Card"]);
    expect(text()).not.toContain("id:");
  });

  it("should stay as a group is renamed there", () => {
    type("Card", "Panel");
    vi.advanceTimersByTime(SHEET_PAUSE);

    expect(members()).toEqual(["back back", "label label", "Card Panel"]);
  });

  it("should go by the names in a project that is none", () => {
    useProjectStore.setState({ prefab: null });
    giveName("label", "title");

    expect(members()).toEqual(["back back", "title title", "Card Card"]);
  });
});
