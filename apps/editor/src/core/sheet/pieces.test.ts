import type { ISheetTyping } from "../types/sheet.type.ts";

import { printSheet } from "@satd/dsl";
import { EPieceKind } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { nest } from "../../test/groups.ts";
import { putPiece, readSaid, readTextDraw } from "../../test/pieces.ts";
import { PIECE_FIELDS } from "../consts/piece-fields.const.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { addPiece } from "../piece/place.helper.ts";
import { changePieces } from "../piece/value.helper.ts";
import { changeSelection } from "../properties/edit.helper.ts";
import { findChange } from "./diff.helper.ts";
import { pickFromSheet, readCopied, readDocument, settleSheet, typeSheet, watchSheet } from "./sync.helper.ts";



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
 * Read the line the text says the settings in
 *
 * @returns The line
 */
function settings(): string | undefined {
  return text().split("\n").find(line => line.includes("piece-settings"))?.trim();
}

/**
 * @description
 * Type something in the text in place of something it has
 *
 * @param before - What is replaced
 * @param after - What stands there then
 * @param leaves - Whether the caret goes to the first line after that
 */
function type(before: string, after: string, leaves: boolean = true): void {
  const source = text().replace(before, () => after);
  const change = findChange(text(), source)!;
  const caret = change.start + change.text.length;
  const how: ISheetTyping = { key: null, joins: true, from: caret, to: caret };

  typeSheet(source, change, how);
  vi.advanceTimersByTime(SHEET_PAUSE);

  if (leaves) {
    pickFromSheet(0, 0);
    vi.advanceTimersByTime(SHEET_PAUSE);
  }
}

describe("what is ready-made in the text", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useDocumentStore.getState().open(putPiece(nest("a"), EPieceKind.BUTTON));
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    stop = watchSheet();
    // A comment of the user's tells whether the text was printed anew.
    type("a {", "// Mine\na {");
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it("should say what it is laid out from, and which part each thing in it is", () => {
    expect(text()).toContain("@group button {\n  piece: button 1;\n  piece-place: 100 100 80 24;\n  piece-screen: 1920 1080;\n  piece-settings: \"text\" \"Button\" \"text-color\" #FFFFFFFF \"color\" #2F7DEBFF \"corner\" 6;\n\n  button_top_left {\n    part: \"button_top_left\";\n");
  });

  it("should go along with what is set on it, and with what is changed by hand", () => {
    useDocumentStore.getState().select([], ["button"]);
    changePieces(PIECE_FIELDS.button.find(({ setting }) => setting.key === "corner")!, () => 12);
    expect(settings()).toBe("piece-settings: \"text\" \"Button\" \"text-color\" #FFFFFFFF \"color\" #2F7DEBFF \"corner\" 12;");
    // As round as it can be it takes two discs, and no sides.
    expect(text()).not.toContain("button_sides");

    useDocumentStore.getState().select(["button_fill"]);
    changeSelection("Set color", textdraw => ({ ...textdraw, color: 0xFF0000FF }));
    expect(text()).toContain("    part: \"button_fill\";\n    own: \"color\";\n");
    expect(text()).toContain("// Mine\n");
  });

  it("should be written where another one is put on the canvas, with every comment where it was", () => {
    addPiece(EPieceKind.BAR);

    expect(text()).toContain("// Mine\n");
    expect(text()).toContain("@group \"Progress bar\" {\n  piece: bar 1;\n");
    expect(text()).toContain("  bar_fill {\n    part: \"bar_fill\";\n");
  });

  it("should be laid out anew by what is typed over, once the caret has left the line", () => {
    type("\"corner\" 6", "\"corner\" 1", false);
    type("\"corner\" 1", "\"corner\" 12", false);
    expect(useSheetStore.getState().draft).not.toBeNull();

    pickFromSheet(0, 0);
    expect(readSaid().values.corner).toBe(12);
    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(5);
    expect(settings()).toContain("\"corner\" 12;");
    expect(text()).toContain("// Mine\n");

    type("piece-place: 100 100 80 24;", "piece-place: 200 100 120 24;");
    expect(readSaid()).toMatchObject({ place: { x: 200, y: 100 }, size: { x: 120, y: 24 } });
    expect(readTextDraw("button_label").position.x).toBe(260);
    expect(text()).toContain("  button_label {\n    part: \"button_label\";\n    text: \"Button\";\n    position: 260 ");
  });

  it("should be laid out as something else once it is said to be that, with what both can be set to", () => {
    type("piece: button 1;", "piece: window 1;");

    expect(readSaid()).toMatchObject({ kind: "window", values: { "text": "Button", "color": 0x2F7DEBFF, "bar-height": 20 } });
    expect(useDocumentStore.getState().history.present.state.textdraws.map(({ id }) => id)).toContain("window_title");
    expect(text()).not.toContain("button_label");
    expect(text()).toContain("  window_title {\n    part: \"window_title\";\n");
  });

  it("should take the text of a rule that is all of a setting as that, and anything else as made by hand", () => {
    type("text: \"Button\"", "text: \"Buy\"");
    expect(readSaid().values.text).toBe("Buy");
    expect(settings()).toContain("\"text\" \"Buy\"");
    expect(text()).not.toContain("own:");

    type("letter-size: 0.3 1.2", "letter-size: 0.4 1.2");
    expect(readTextDraw("button_label").own).toEqual(["letterSize"]);
    expect(text()).toContain("    own: \"letter-size\";\n");
  });

  it("should stay what it was where a line of it cannot be read, and say what is wrong", () => {
    const { piece } = { piece: readSaid() };

    type("\"corner\" 6", "\"corner\" round");
    expect(readSaid()).toEqual(piece);
    expect(useSheetStore.getState().said?.reading.faults.map(({ message }) => message)).toEqual(["\"corner\" takes a number from 0 to 224. This is not one: round."]);

    type("\"corner\" round", "\"corner\" 3");
    expect(readSaid().values.corner).toBe(3);

    type("piece-place: 100 100 80 24;", "piece-place: 100 100 80;");
    expect(readSaid().size).toEqual({ x: 80, y: 24 });
    expect(readTextDraw("button_label").part).toBe("button_label");
    expect(text()).toContain("piece-place: 100 100 80 24;");
  });

  it("should be a plain group once the line that says what it is is gone, and have no parts then", () => {
    type("  piece: button 1;\n", "");
    expect(useDocumentStore.getState().history.present.state.groups).toEqual([{ id: "button", name: "button", group: null }]);
    expect(text()).not.toContain("part:");
    expect(text()).toContain("// Mine\n");
  });

  it("should keep what its colors follow as anything else of it is typed over", () => {
    const named = { color: { palette: "shop", color: "blue" } };
    const { state } = useDocumentStore.getState().history.present;
    const palettes = [{ id: "shop", name: "Shop", version: 1, colors: [{ id: "blue", name: "blue", color: 0x2F7DEBFF }] }];

    useDocumentStore.getState().open({ ...state, palettes, groups: state.groups.map(group => group.piece === undefined ? group : { ...group, piece: { ...group.piece, named } }), textdraws: state.textdraws.map(textdraw => textdraw.part === undefined || textdraw.part === "button_label" ? textdraw : { ...textdraw, named }) });
    type("\"corner\" 6", "\"corner\" 7");
    expect([readSaid().values.corner, readSaid().named]).toEqual([7, named]);

    type("\"color\" $blue", "\"color\" #112233FF");
    expect([readSaid().values.color, readSaid().named, readTextDraw("button_fill").named]).toEqual([0x112233FF, undefined, undefined]);
  });

  describe("once a chat changed its TextDraws and left the lines about the whole", () => {
    // The guide for AI chats asks for just that.
    const answer = (): string => text().replaceAll("    color: #2F7DEBFF;", "    color: #FF0000FF;").replace("    text: \"Button\";", "    text: \"Buy now\";");

    /**
     * @description
     * Set the corner of it, which lays it out anew, and read what it looks like then
     *
     * @returns Its color and its text, as its group says them and as its TextDraws do
     */
    const setCorner = (): ReadonlyArray<unknown> => {
      const { groups } = useDocumentStore.getState().history.present.state;

      useDocumentStore.getState().select([], [groups.find(({ piece }) => piece !== undefined)!.id]);
      changePieces(PIECE_FIELDS.button.find(({ setting }) => setting.key === "corner")!, () => 2);

      const { color, text: words } = readSaid().values;

      return [color, words, readTextDraw("button_fill").color, readTextDraw("button_label").text];
    };

    const RED = [0xFF0000FF, "Buy now", 0xFF0000FF, "Buy now"];

    it("should be what those say where the answer is pasted in the text of an empty project, and stay so as it is set to something else", () => {
      const source = answer();

      useDocumentStore.getState().open(nest());
      type("", source);

      expect(settings()).toContain("\"text\" \"Buy now\"");
      expect(setCorner()).toEqual(RED);
    });

    it("should be what those say where it is opened as a file", () => {
      useDocumentStore.getState().open(readDocument(answer(), "Answer")!);

      expect(setCorner()).toEqual(RED);
    });

    it("should have the line about the whole brought to those where it is opened as a file, and say nothing of that, since nothing was wrong with the file", () => {
      const source = answer();

      useSheetStore.getState().open(source);
      useDocumentStore.getState().open(readDocument(source, "Answer")!);

      expect(settings()).toContain("\"text\" \"Buy now\"");
      expect(useSheetStore.getState().note).toBeNull();
    });

    it("should be what those say where it is pasted on the canvas", () => {
      const { groups, textdraws } = readCopied(answer())!;

      useDocumentStore.getState().open(insertTextDraws(nest(), textdraws, groups)[0]);

      expect([readSaid().values.color, readTextDraw("button_fill").color, readTextDraw("button_label").text]).toEqual([0xFF0000FF, 0xFF0000FF, "Buy now"]);
      expect(setCorner()).toEqual(RED);
    });
  });

  it("should have the words a chat gave a ring that said how full it was look as where they are typed over on the canvas, in the text as well", () => {
    useDocumentStore.getState().open(putPiece(nest(), EPieceKind.RADIAL, { dots: 8 }));

    const answer = text().replace("text: \"60%\";", "text: \"HP\";");

    useDocumentStore.getState().change("Type", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.part === "radial_label" ? { ...textdraw, text: "HP" } : textdraw) }));

    const { state } = useDocumentStore.getState().history.present;

    expect(answer).toContain("letter-size: 0.338 1.408;");
    useDocumentStore.getState().open(nest());
    type("", answer);
    expect(useDocumentStore.getState().history.present.state.textdraws).toEqual(state.textdraws);
    expect(text()).toContain("letter-size: 0.31 1.408;");
    expect(text()).not.toContain("own:");
  });

  it("should be the document it was once its text is typed into another project whole", () => {
    const { state } = useDocumentStore.getState().history.present;

    expect(text().replace("// Mine\n", "")).toBe(printSheet(state));
  });
});
