import type { ITextDraw } from "@satd/model";

import type { IPawnSettings } from "../types/export.type.ts";

import { undoLabel } from "@satd/history";
import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";
import { EAccentStyle, EColorStyle, ELineEnding, EPawnTarget, ESetterPolicy, EVariableShape } from "@satd/pawn";
import { beforeEach, describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { writeScript } from "../export/script.helper.ts";
import { importTextDraws } from "./import.helper.ts";
import { readScript } from "./reading.helper.ts";



/**
 * @description
 * TextDraws of each kind, each with everything its kind reads set to something of its own, in numbers that are not round
 */
const TEXTDRAWS: ReadonlyArray<ITextDraw> = [
  createTextDraw({
    id: "text",
    name: "Speed",
    text: "~r~128 \\ \"km/h\" ñÉ ~n~ 50%",
    position: { x: 320.1, y: -12.345 },
    letterSize: { x: 0.29, y: 1.7999 },
    textSize: { x: 0, y: 200.7 },
    alignment: EAlignment.CENTER,
    color: 0xFF0000FF,
    useBox: true,
    boxColor: 0x00000080,
    shadow: 0,
    outline: -1,
    backgroundColor: 0x12345678,
    font: EFont.PRICEDOWN,
    proportional: false,
    selectable: true,
  }),
  createTextDraw({ id: "plain", name: "Plain" }),
  createTextDraw({ id: "sprite", name: "Needle", scope: EScope.PLAYER, text: "ld_beat:chit", font: EFont.SPRITE, position: { x: 1e-7, y: 100000.13 }, textSize: { x: -24.6, y: 24.3 }, color: 0xFFFFFF7F, selectable: true }),
  createTextDraw({
    id: "preview",
    name: "Car",
    scope: EScope.PLAYER,
    font: EFont.PREVIEW,
    textSize: { x: 48.2, y: 48.4 },
    color: 0xFFFFFFFF,
    backgroundColor: 0,
    preview: { model: 411, rotation: { x: -10.1, y: 0, z: 30.3 }, zoom: 0.87, vehicleColors: [3, -1] },
  }),
];

/**
 * @description
 * Read the TextDraws of the document, without what an import makes anew
 *
 * @returns The TextDraws, with no id
 */
function read(): Array<Omit<ITextDraw, "id">> {
  return useDocumentStore.getState().history.present.state.textdraws.map(({ id: _id, ...textdraw }) => textdraw);
}

/**
 * @description
 * Fill the store's document, as one step
 *
 * @param textdraws - The TextDraws it has from then on
 */
function fill(textdraws: ReadonlyArray<ITextDraw>): void {
  useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws }));
}

describe("importing from Pawn", () => {
  beforeEach(() => {
    useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN);
    useImportStore.getState().take("x;");
  });

  it("should add the TextDraws over the ones there are, as one step, and select them", () => {
    fill([createTextDraw({ id: "a", name: "Logo" })]);

    const { past } = useDocumentStore.getState().history;

    importTextDraws(readScript("Logo = TextDrawCreate(1.0, 2.0, \"a\"); Clock = TextDrawCreate(1.0, 2.0, \"b\");"), false);

    const { history, selection } = useDocumentStore.getState();
    const { textdraws } = history.present.state;

    expect(textdraws.map(textdraw => textdraw.name)).toEqual(["Logo", "Logo2", "Clock"]);
    expect(textdraws.slice(1).map(textdraw => textdraw.position)).toEqual([{ x: 1, y: 2 }, { x: 1, y: 2 }]);
    expect(selection).toEqual(textdraws.slice(1).map(textdraw => textdraw.id));
    expect(history.past).toHaveLength(past.length + 1);
    expect(undoLabel(history)).toBe("Import from Pawn");
  });

  it("should put them in place of the ones there are, under the names the code has, and bring those back with one undo", () => {
    fill([createTextDraw({ id: "a", name: "Logo" })]);
    importTextDraws(readScript("Logo = TextDrawCreate(1.0, 2.0, \"new\");"), true);

    expect(read()).toMatchObject([{ name: "Logo", text: "new" }]);

    useDocumentStore.getState().undo();

    expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["a"]);
  });

  it("should let go of the code and close its dialog, and leave both when there is nothing to import", () => {
    importTextDraws(readScript("x;"), true);

    expect(useDialogStore.getState().dialog).toBe(EDialog.IMPORT_PAWN);
    expect(useImportStore.getState().source).toBe("x;");
    expect(useDocumentStore.getState().history.past).toHaveLength(0);

    importTextDraws(readScript("a = TextDrawCreate(1.0, 2.0, \"a\");"), false);

    expect(useDialogStore.getState().dialog).toBeNull();
    expect(useImportStore.getState().source).toBe("");
  });

  it("should remember what the code computed, so that an export writes it back until the value is changed", () => {
    importTextDraws(readScript("Clock = TextDrawCreate(HUD_X + 4.0, 2.0, \"12:00\");"), false);

    const { settings } = useExportStore.getState();
    const { textdraws } = useDocumentStore.getState().history.present.state;

    expect(writeScript(textdraws, settings).code.source).toContain("TextDrawCreate(HUD_X + 4.0, 2.0, \"12:00\")");
    expect(writeScript(textdraws.map(textdraw => ({ ...textdraw, position: { x: 10, y: 2 } })), settings).code.source).toContain("TextDrawCreate(10.0, 2.0, \"12:00\")");
  });

  describe("what was just exported", () => {
    const shapes: ReadonlyArray<readonly [string, Partial<IPawnSettings>]> = [
      ["for open.mp, as it comes", {}],
      ["for SA-MP, as it comes", { target: EPawnTarget.SAMP }],
      ["with every setter, in functions", { setters: ESetterPolicy.ALL, functions: true, functionName: "Hud", indent: "    " }],
      ["with colors in decimal, accents as bytes and the line endings of Windows", { target: EPawnTarget.SAMP, colorStyle: EColorStyle.DECIMAL, accents: EAccentStyle.RAW, lineEnding: ELineEnding.CRLF }],
      ["with nothing declared, the short name of the setter of vehicle colors, and nothing written for what SA-MP's defaults are not known for", { declarations: false, longNames: false, unknownDefaults: false }],
    ];

    it.each(shapes)("should give the same TextDraws, field for field: %s", (_, pawn) => {
      fill(TEXTDRAWS);

      const before = read();
      const { code, issues } = writeScript(TEXTDRAWS, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, ...pawn } });
      const reading = readScript(code.source);

      expect(issues).toEqual([]);
      expect([...reading.unread, ...reading.guessed]).toEqual([]);

      importTextDraws(reading, true);

      expect(read()).toEqual(before);
    });

    it("should give what the game does not read of a TextDraw back only when all setters were written", () => {
      const sprite = createTextDraw({ id: "a", name: "Needle", text: "ld_beat:chit", font: EFont.SPRITE, shadow: 0 });
      const shadowOf = (setters: IPawnSettings["setters"]): number | undefined => {
        const { code } = writeScript([sprite], { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, setters } });

        importTextDraws(readScript(code.source), true);

        return read()[0]?.shadow;
      };

      expect(shadowOf(ESetterPolicy.ALL)).toBe(0);
      expect(shadowOf(ESetterPolicy.CHANGED)).toBe(2);
    });

    it("should give the same TextDraws under the names of their places when they are kept in arrays", () => {
      const { code } = writeScript(TEXTDRAWS, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, variables: EVariableShape.ARRAY, globalArray: "hud", playerArray: "playerHud" } });

      fill(TEXTDRAWS);

      const before = read();

      importTextDraws(readScript(code.source), true);

      expect(read()).toEqual(before.map((textdraw, index) => ({ ...textdraw, name: ["hud_0", "hud_1", "playerHud_0", "playerHud_1"][index] })));
    });
  });
});
