import type { ISheetTyping } from "../types/sheet.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { GILDED, keepPalettes, regild, SHOP } from "../../test/palettes.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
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
 * Type something in the text in place of something it has, as a step of its own
 *
 * @param before - What is replaced
 * @param after - What stands there then
 */
function type(before: string, after: string): void {
  const source = text().replace(before, () => after);
  const change = findChange(text(), source)!;
  const caret = change.start + change.text.length;
  const how: ISheetTyping = { key: null, joins: true, from: caret, to: caret };

  typeSheet(source, change, how);
  vi.advanceTimersByTime(SHEET_PAUSE);
}

/**
 * @description
 * Read the first TextDraw of the document
 *
 * @returns The TextDraw
 */
function first() {
  return useDocumentStore.getState().history.present.state.textdraws[0];
}

describe("the text of a document whose colors follow a palette", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    keepPalettes(SHOP);
    useDocumentStore.getState().open(createDocument({ name: "Shop", palettes: [SHOP], textdraws: [createTextDraw({ id: "a", name: "a", position: { x: 1, y: 2 }, ...GILDED })] }));
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    stop = watchSheet();
    // A comment of the user's tells whether the text was printed anew.
    type("a {", "// Mine\na {");
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it("should leave what the colors follow as it is while anything else is typed", () => {
    type("position: 1 2;", "position: 5 2;");

    expect(first()).toMatchObject({ position: { x: 5 }, ...GILDED });

    type("a {", "b {");

    expect(first()).toMatchObject({ name: "b", ...GILDED });
    expect(useDocumentStore.getState().history.present.state.palettes).toEqual([SHOP]);
  });

  it("should have a color be free that is typed over, and keep the palette, which only what is done elsewhere takes along", () => {
    type("#F2C14E", "#112233");

    expect(first()).toMatchObject({ color: 0x112233FF });
    expect(first()).not.toHaveProperty("named");
    expect(useDocumentStore.getState().history.present.state.palettes).toEqual([SHOP]);

    useDocumentStore.getState().undo();

    expect(first()).toMatchObject(GILDED);
  });

  it("should have the number a palette comes to written where it stands, and nothing where only a palette is another", () => {
    useDocumentStore.getState().change("Change gold", document => ({ ...document, palettes: [regild(0x112233FF)] }));

    expect(text()).toContain("// Mine\na {\n");
    expect(text()).toContain("#112233");

    const before = text();

    useDocumentStore.getState().change("Rename Los Santos", document => ({ ...document, palettes: [{ ...document.palettes[0]!, name: "Bank" }] }));

    expect(text()).toBe(before);
    expect(useSheetStore.getState().said?.document).toBe(useDocumentStore.getState().history.present.state);

    type("position: 1 2;", "position: 5 2;");

    expect(useDocumentStore.getState().history.present.state.palettes[0]?.name).toBe("Bank");
  });

  it("should be one of the document as it is opened again, with nothing said of it", () => {
    const [source, document] = [text(), useDocumentStore.getState().history.present.state];

    stop();
    useSheetStore.getState().open(source);
    useDocumentStore.getState().open(document);
    stop = watchSheet();

    expect(text()).toBe(source);
    expect(useSheetStore.getState().note).toBeNull();
    expect(useDocumentStore.getState().history.present.state).toBe(document);
  });
});
