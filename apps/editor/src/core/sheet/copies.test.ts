import type { ISheetTyping } from "../types/sheet.type.ts";

import { printSheet } from "@satd/dsl";
import { EPieceKind } from "@satd/model";
import { scaleNumbers, updateCopies } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { nest } from "../../test/groups.ts";
import { putPiece } from "../../test/pieces.ts";
import { editCopies, knowPrefabs, makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ungroupSelection } from "../group/change.helper.ts";
import { shiftTextDraw } from "../move/move.helper.ts";
import { followIn } from "../prefab/naming.helper.ts";
import { addPrefab } from "../prefab/place.helper.ts";
import { changeSelection } from "../properties/edit.helper.ts";
import { findChange } from "./diff.helper.ts";
import { readCopied, readDocument, readText, settleSheet, typeSheet, watchSheet } from "./sync.helper.ts";



const PREFAB = makePrefab();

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
 * Find a TextDraw of the document
 *
 * @param id - Its id
 * @returns The TextDraw
 */
function find(id: string) {
  return useDocumentStore.getState().history.present.state.textdraws.find(textdraw => textdraw.id === id);
}

describe("a copy of a prefab in the text", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    knowPrefabs(PREFAB);
    editCopies(nest("a"), PREFAB, 0);
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    stop = watchSheet();
    // A comment of the user's tells whether the text was printed anew.
    type("a {", "// Mine\na {");
    vi.advanceTimersByTime(SHEET_PAUSE);
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it("should say what it follows, and which part each thing in it is", () => {
    expect(text()).toContain("@group Button {\n  prefab: \"Button\" \"p1\";\n  prefab-version: 1000;\n  prefab-place: 0 100;\n\n  back {\n    part: \"back\";\n");
  });

  it("should say what of it is its own as soon as it is typed, right under which part it is, and leave the rest as it was typed", () => {
    type("text: \"Button\"", "text: \"Buy\"");

    expect(find("label")).toMatchObject({ text: "Buy", own: ["text"] });
    expect(text()).toContain("  label {\n    part: \"label\";\n    own: \"text\";\n    text: \"Buy\";\n");
    expect(text()).toContain("// Mine\n");

    useDocumentStore.getState().undo();

    expect(text()).not.toContain("own:");
    expect(text()).toContain("text: \"Button\"");
  });

  it("should have what a chat changed in it for its own, wherever the answer comes in, and keep it as the prefab is changed", () => {
    // The guide for AI chats has them leave the lines that say what is a copy's own.
    const answer = text().replace("text: \"Button\"", "text: \"Buy now\"");
    const [canvas, file] = [readCopied(answer)!, readDocument(answer, "Answer")!];

    useDocumentStore.getState().open(nest());
    typeSheet(answer, findChange(text(), answer)!, { key: null, joins: true, from: 0, to: 0 });
    vi.advanceTimersByTime(SHEET_PAUSE);

    const typed = useDocumentStore.getState().history.present.state;
    const next = revisePrefab(PREFAB, "back", { color: 0xFF0000FF });

    for (const document of [typed, file, insertTextDraws(nest(), canvas.textdraws, canvas.groups)[0]]) {
      const updated = updateCopies(document, next, followIn(document, scaleNumbers));
      const [back, label] = ["back", "label"].map(part => updated.textdraws.find(textdraw => textdraw.part === part));

      expect(document.textdraws.filter(({ own }) => own !== undefined).map(({ own, part }) => [part, own])).toEqual([["label", ["text"]]]);
      expect([back?.color, label?.text]).toEqual([0xFF0000FF, "Buy now"]);
    }
  });

  it("should be handed out as of the version the prefab is in where that left it as it is, so that what a chat changed in it stays its own wherever the answer comes in", () => {
    // Nothing of a copy is other as the prefab is given a setting, and it goes on saying that it is of the version before.
    const next = revisePrefab(PREFAB, "label", {});

    knowPrefabs(next);

    expect(text()).toContain("  prefab-version: 1000;\n");
    expect(readText()).toBe(text().replace("prefab-version: 1000;", "prefab-version: 2000;"));

    const answer = readText().replace("text: \"Button\"", "text: \"Buy now\"");
    const [canvas, file] = [readCopied(answer)!, readDocument(answer, "Answer")!];

    typeSheet(answer, findChange(text(), answer)!, { key: null, joins: true, from: 0, to: 0 });
    vi.advanceTimersByTime(SHEET_PAUSE);

    const typed = useDocumentStore.getState().history.present.state;
    const red = revisePrefab(next, "back", { color: 0xFF0000FF });

    for (const document of [typed, file, insertTextDraws(nest(), canvas.textdraws, canvas.groups)[0]]) {
      const updated = updateCopies(document, red, followIn(document, scaleNumbers));
      const [back, label] = ["back", "label"].map(part => updated.textdraws.find(textdraw => textdraw.part === part));

      expect([back?.color, label?.text]).toEqual([0xFF0000FF, "Buy now"]);
    }
  });

  it("should leave what is ready-made beside it where the text says it is, though its edges fall on no pixel there", () => {
    const made = putPiece(nest("a"), EPieceKind.BUTTON);
    const moved = { ...made, textdraws: made.textdraws.map(textdraw => textdraw.part === undefined ? textdraw : shiftTextDraw(textdraw, { x: 0.15, y: 0.1 })) };
    const document = readDocument(printSheet(editCopies(moved, PREFAB, 0)), "Answer")!;

    expect(document.textdraws.map(({ name, position }) => [name, position])).toEqual(useDocumentStore.getState().history.present.state.textdraws.map(({ name, position }) => [name, position]));
  });

  it("should be the document it was once the text that is handed out is pasted over it", () => {
    knowPrefabs(revisePrefab(PREFAB, "label", {}));

    const { state } = useDocumentStore.getState().history.present;
    const handed = readText();

    typeSheet(handed, findChange(text(), handed)!, { key: null, joins: true, from: 0, to: 0 });
    vi.advanceTimersByTime(SHEET_PAUSE);

    expect(useDocumentStore.getState().history.present.state.groups).toEqual(state.groups);
    expect(text()).toContain("  prefab-version: 1000;\n");
  });

  it("should have what a chat changed in it written as its own where the answer is opened as a file, and say nothing of that, since nothing was wrong with the file", () => {
    const answer = text().replace("text: \"Button\"", "text: \"Buy now\"");

    useSheetStore.getState().open(answer);
    useDocumentStore.getState().open(readDocument(answer, "Answer")!);

    expect(text()).toContain("    own: \"text\";\n    text: \"Buy now\";\n");
    expect(useSheetStore.getState().note).toBeNull();
  });

  it("should say of a part that is typed over that it is missing, and of no name on the way, and nothing once it is typed again", () => {
    const over = (names: ReadonlyArray<string>): void => names.slice(1).forEach((name, index) => {
      type(`part: "${names[index]}"`, `part: "${name}"`);
      vi.advanceTimersByTime(SHEET_PAUSE);
    });

    over(["label", "labe", "lab", "lablet"]);

    expect(text()).toContain("  prefab-without: \"label\";\n");

    over(["lablet", "labl", "lab", "label"]);

    expect(text()).not.toContain("prefab-without");
    expect(text()).toContain("  label {\n    part: \"label\";\n    text: \"Button\";\n");
  });

  it("should follow again in what the user takes out of its own", () => {
    type("text: \"Button\"", "text: \"Buy\"");
    text();
    vi.advanceTimersByTime(SHEET_PAUSE);
    type("    own: \"text\";\n", "", { joins: false });

    expect(find("label")?.own).toBeUndefined();
    expect(text()).not.toContain("own:");
  });

  it("should say what a change on the canvas makes its own, and where it stands once it was moved", () => {
    useDocumentStore.getState().select(["label"]);
    changeSelection("Set color", textdraw => ({ ...textdraw, color: 0xFF0000FF }));

    expect(text()).toContain("    part: \"label\";\n    own: \"color\";\n");

    useDocumentStore.getState().change("Move", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.group === null ? textdraw : { ...textdraw, position: { x: textdraw.position.x + 10, y: textdraw.position.y }, textSize: textdraw.id === "label" ? { x: textdraw.textSize.x + 10, y: textdraw.textSize.y } : textdraw.textSize }) }));

    expect(text()).toContain("  prefab-place: 10 100;\n");
    expect(text()).toContain("// Mine\n");
    expect(text().match(/own:/g)).toHaveLength(1);
  });

  it("should go along where the prefab is followed, with every comment where it was", () => {
    const next = revisePrefab(PREFAB, "label", { color: 0x00FF00FF });

    useDocumentStore.getState().change("Update Button", document => updateCopies(document, next, followIn(document, textdraws => textdraws)));

    expect(text()).toContain("  prefab-version: 2000;\n");
    expect(text()).toContain("color: #00FF00FF;");
    expect(text()).toContain("// Mine\n");
    expect(text()).not.toContain("own:");
  });

  it("should be a part of the copy once where a rule is copied by hand, and lose no comment for it", () => {
    const [rule] = / {2}label \{[^}]*\}\n/.exec(text()) ?? [""];

    type(rule, `${rule}\n${rule.replace("label", "other")}`, { joins: false });

    expect([find("label")?.part, find("other")?.part]).toEqual(["label", undefined]);
    expect(text().match(/part: "label"/g)).toHaveLength(1);
    expect(text()).toContain("// Mine\n");
  });

  it("should have what was put into it and is no part of it changed as anything else, with every comment where it was", () => {
    type("  @group art {", "  extra { shadow: 1; } // Mine too\n\n  @group art {", { joins: false });
    useDocumentStore.getState().select(["extra"]);
    changeSelection("Set shadow", textdraw => ({ ...textdraw, shadow: 3 }));

    expect(text()).toContain("  extra { shadow: 3; } // Mine too\n");
    expect(text()).toContain("// Mine\n");
    expect(find("extra")).not.toHaveProperty("own");
  });

  it("should be written where another one is put on the canvas, with every comment where it was", () => {
    addPrefab(PREFAB);

    expect(text()).toContain("// Mine\n");
    expect(text()).toContain("@group \"Button 2\" {\n  prefab: \"Button\" \"p1\";\n");
    expect(text().match(/part: "icon";/g)).toHaveLength(2);
  });

  it("should say nothing of the prefab once it is taken apart, and be the printed document but for what the user wrote", () => {
    useDocumentStore.getState().select([], ["Button"]);
    ungroupSelection();

    expect(text()).not.toMatch(/prefab|part:/);
    expect(text().replace("// Mine\n", "")).toBe(printSheet(useDocumentStore.getState().history.present.state));
  });
});
