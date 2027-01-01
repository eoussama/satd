import type { IDocument, ITextDraw } from "@satd/model";

import type { TPaletteColors } from "../enums/palette-colors.enum.ts";
import type { IPawnSettings } from "../types/export.type.ts";

import { undoLabel } from "@satd/history";
import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";
import { EAccentStyle, EColorStyle, ELineEnding, EPawnTarget, ESetterPolicy, EVariableShape } from "@satd/pawn";
import { beforeEach, describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useImportStore } from "../../state/import.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { keepPalettes, makePalette } from "../../test/palettes.ts";
import { readTabNames } from "../../test/tabs.ts";
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { writeScript } from "../export/script.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { importAsProject, importTextDraws } from "./import.helper.ts";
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

    expect(writeScript(textdraws, settings).code).toContain("TextDrawCreate(HUD_X + 4.0, 2.0, \"12:00\")");
    expect(writeScript(textdraws.map(textdraw => ({ ...textdraw, position: { x: 10, y: 2 } })), settings).code).toContain("TextDrawCreate(10.0, 2.0, \"12:00\")");
  });

  describe("the names the code has for its colors", () => {
    const script = "#define COLOR_GOLD 0xF2C14EFF\n#define PANEL 0x10141FFF\na = TextDrawCreate(1.0, 2.0, \"a\");\nTextDrawColor(a, COLOR_GOLD);\nTextDrawBoxColor(a, (PANEL & 0xFFFFFF00) | 0xE0);";
    const present = (): IDocument => useDocumentStore.getState().history.present.state;

    it("should come in as a palette of the project alone, in the step of the import", () => {
      useImportStore.getState().take(script, "shop.pwn");
      importTextDraws(readScript(script), false);

      const [palette] = present().palettes;

      expect(present().palettes.map(({ colors, name }) => [name, colors.map(color => color.name)])).toEqual([["shop", ["COLOR_GOLD", "PANEL"]]]);
      expect(present().textdraws[0]?.named).toEqual({ color: { palette: palette?.id, color: "COLOR_GOLD" }, boxColor: { palette: palette?.id, color: "PANEL", alpha: 0xE0 } });
      expect(usePaletteStore.getState().palettes).toEqual([]);

      useDocumentStore.getState().undo();

      expect(present().palettes).toEqual([]);
    });

    it("should go out under the names the code had, once names are asked for, and come in again as the same", () => {
      importTextDraws(readScript(script), false);

      const { settings } = useExportStore.getState();
      const write = (paletteColors: TPaletteColors): string => writeScript(present().textdraws, { ...settings, pawn: { ...settings.pawn, paletteColors } }, undefined, [], present().palettes).code;
      const { palettes } = present();

      expect(write(EPaletteColors.VALUES)).not.toContain("#define");
      expect(write(EPaletteColors.NAMES)).toContain("// Script\n#define COLOR_GOLD 0xF2C14EFF\n#define PANEL 0x10141FFF\n");

      importTextDraws(readScript(write(EPaletteColors.NAMES)), false);

      expect(present().palettes).toEqual(palettes);
      expect(new Set(present().textdraws.map(({ named }) => JSON.stringify(named))).size).toBe(1);
    });

    it("should go out under those names also where the code computes with them, and under others once they are of something else", () => {
      const source = "#define COLOR_GOLD 0xF2C14EFF\nnew Text:a;\na = TextDrawCreate(1.0, 2.0, \"a\");\nTextDrawColor(a, COLOR_GOLD);\nTextDrawBoxColor(a, Fade(COLOR_GOLD, random(3)));\n";

      importTextDraws(readScript(source), false);
      useExportStore.getState().setPawn({ paletteColors: EPaletteColors.NAMES });

      const write = (): ReturnType<typeof writeScript> => {
        const { palettes, textdraws } = useDocumentStore.getState().history.present.state;

        return writeScript(textdraws, useExportStore.getState().settings, textdraws, [], palettes);
      };

      expect(write().code).toContain("#define COLOR_GOLD 0xF2C14EFF\n");
      expect(write().code).toContain("(a, COLOR_GOLD);");
      expect(write().code).toContain("(a, Fade(COLOR_GOLD, random(3)));");
      expect(write().issues.map(({ message }) => message)).toEqual(["The code takes Fade from its script, and compiles there."]);

      // A gold of another palette is not the one the script means.
      useDocumentStore.getState().change("Change", document => ({ ...document, palettes: [makePalette("other", { gold: 1 }, "Other")], textdraws: document.textdraws.map(textdraw => ({ ...textdraw, color: 1, named: { color: { palette: "other", color: "gold" } } })) }));
      expect(write().code).toContain("#define TD_COLOR_GOLD 0x00000001\n");
      expect(write().code).toContain("(a, Fade(COLOR_GOLD, random(3)));");

      // Nor is one that is called as that is.
      useDocumentStore.getState().change("Change", document => ({ ...document, palettes: document.palettes.map(palette => ({ ...palette, colors: palette.colors.map(color => ({ ...color, name: "COLOR_GOLD" })) })) }));
      expect(write().code).toContain("#define COLOR_GOLD_2 0x00000001\n");
    });

    it("should go out as the code has them also in a project that was made when COLOR_GOLD was read as gold", () => {
      importTextDraws(readScript("#define COLOR_GOLD 0xF2C14EFF\nnew Text:a;\na = TextDrawCreate(1.0, 2.0, \"a\");\nTextDrawColor(a, COLOR_GOLD);\nTextDrawBoxColor(a, Fade(COLOR_GOLD, random(3)));\n"), false);
      useExportStore.getState().setPawn({ paletteColors: EPaletteColors.NAMES });
      useDocumentStore.getState().change("Change", document => ({ ...document, palettes: document.palettes.map(palette => ({ ...palette, colors: palette.colors.map(color => ({ ...color, name: "gold" })) })) }));

      const { palettes, textdraws } = present();
      const { code, issues } = writeScript(textdraws, useExportStore.getState().settings, textdraws, [], palettes);

      expect(code.match(/#define.*/g)).toEqual(["#define COLOR_GOLD 0xF2C14EFF"]);
      expect(code).toContain("(a, COLOR_GOLD);");
      expect(issues.map(({ message }) => message)).toEqual(["The code takes Fade from its script, and compiles there."]);
    });

    it("should go out whole where they are longer than the name of a color can be", () => {
      const names = ["COLOR_BACKGROUND_OF_THE_MAIN_PANEL", "COLOR_BACKGROUND_OF_THE_MAIN_PAGES", "TD_COLOR_THE_LARGE_PALETTE_OF_LOS_SANTOS_GOLD"];

      importTextDraws(readScript(names.map((name, index) => `#define ${name} ${index}\nt${index} = TextDrawCreate(1.0, 2.0, "a");\nTextDrawColor(t${index}, ${name});\n`).join("")), false);
      useExportStore.getState().setPawn({ paletteColors: EPaletteColors.NAMES });

      const write = (): ReadonlyArray<string | undefined> => {
        const { palettes, textdraws } = present();
        const { code, issues } = writeScript(textdraws, useExportStore.getState().settings, textdraws, [], palettes);

        return [...Array.from(code.matchAll(/#define (\w+)/g), ([, name]) => name), ...issues.filter(({ severity }) => severity !== null).map(({ message }) => message)];
      };

      expect(present().palettes[0]?.colors.map(({ name }) => name.length)).toEqual([31, 31, 31]);
      expect(write()).toEqual(names);

      // Once it is called otherwise it has that name, as any color has.
      useDocumentStore.getState().change("Change", document => ({ ...document, palettes: document.palettes.map(palette => ({ ...palette, colors: palette.colors.map((color, index) => index === 0 ? { ...color, name: "panel" } : color) })) }));
      expect(write()).toEqual(["TD_COLOR_PANEL", ...names.slice(1)]);
    });

    it("should be left behind where their values are asked for, and be asked about anew with the next code", () => {
      useImportStore.getState().setAsPalette(false);
      importTextDraws(readScript(script), false);

      expect(present().palettes).toEqual([]);
      expect(present().textdraws[0]).toMatchObject({ color: 0xF2C14EFF, boxColor: 0x10141FE0 });
      expect(present().textdraws[0]?.named).toBeUndefined();
      expect(useImportStore.getState().asPalette).toBe(true);
    });

    it("should follow the palette of the browser that is the very same, and be written into the text of the document", () => {
      const kept = { ...makePalette("kept", { COLOR_GOLD: 0xF2C14EFF, PANEL: 0x10141FFF }, "Script") };

      keepPalettes(kept);
      importTextDraws(readScript(script), true);

      expect(present().palettes).toEqual([kept]);
      expect(present().textdraws[0]?.named?.color?.palette).toBe("kept");
    });
  });

  describe("into a document that has nothing else", () => {
    const script = "new Text:td[3];\ntd[0] = TextDrawCreate(1.0, 2.0, \"a\"); td[1] = TextDrawCreate(1.0, 2.0, \"b\");";

    /**
     * @description
     * Write the document as it is now, the way its project says
     *
     * @returns The code
     */
    const write = (): string => writeScript(useDocumentStore.getState().history.present.state.textdraws, useExportStore.getState().settings).code;

    it("should have it exported under the names of the code, whether it was empty or was replaced", () => {
      importTextDraws(readScript(script), false);

      expect(useExportStore.getState().settings.pawn.variables).toBe(EVariableShape.SCRIPT);
      expect(write()).toContain("new Text:td[3];\n\ntd[0] = TextDrawCreate(");

      useExportStore.getState().setPawn({ variables: EVariableShape.ARRAY });
      importTextDraws(readScript(script), true);

      expect(useExportStore.getState().settings.pawn.variables).toBe(EVariableShape.SCRIPT);
    });

    it("should leave how the project is exported to one that has something of its own", () => {
      fill([createTextDraw({ id: "a", name: "Logo" })]);
      importTextDraws(readScript(script), false);

      expect(useExportStore.getState().settings.pawn.variables).toBe(EVariableShape.NAMED);
      expect(write()).toContain("new Text:Logo;\nnew Text:td_0;");
    });

    it("should be exported under the names it has once the import was undone, and under those of the code once it is redone", () => {
      importTextDraws(readScript(script), false);
      useDocumentStore.getState().undo();
      fill([createTextDraw({ id: "a", name: "Logo" })]);

      expect(write()).toContain("new Text:Logo;");

      useDocumentStore.getState().undo();
      useDocumentStore.getState().undo();
      importTextDraws(readScript(script), false);

      expect(write()).toContain("td[1] = TextDrawCreate(");
    });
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
      const reading = readScript(code);

      expect(issues).toEqual([]);
      expect([...reading.unread, ...reading.guessed]).toEqual([]);

      importTextDraws(reading, true);

      expect(read()).toEqual(before);
    });

    it("should give what the game does not read of a TextDraw back only when all setters were written", () => {
      const sprite = createTextDraw({ id: "a", name: "Needle", text: "ld_beat:chit", font: EFont.SPRITE, shadow: 0 });
      const shadowOf = (setters: IPawnSettings["setters"]): number | undefined => {
        const { code } = writeScript([sprite], { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, setters } });

        importTextDraws(readScript(code), true);

        return read()[0]?.shadow;
      };

      expect(shadowOf(ESetterPolicy.ALL)).toBe(0);
      expect(shadowOf(ESetterPolicy.CHANGED)).toBe(2);
    });

    it("should give the same TextDraws under the names of their places when they are kept in arrays", () => {
      const { code } = writeScript(TEXTDRAWS, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, variables: EVariableShape.ARRAY, globalArray: "hud", playerArray: "playerHud" } });

      fill(TEXTDRAWS);

      const before = read();

      importTextDraws(readScript(code), true);

      expect(read()).toEqual(before.map((textdraw, index) => ({ ...textdraw, name: ["hud_0", "hud_1", "playerHud_0", "playerHud_1"][index] })));
    });
  });

  describe("as a project of its own", () => {
    it("should open one on a tab beside the others, called what the file is, with what the code computed remembered there", () => {
      fill([createTextDraw({ id: "a", name: "Old" })]);
      useImportStore.getState().take("x;", "bank.main.pwn");
      importAsProject(readScript("Logo = TextDrawCreate(GetX(), 2.0, \"a\");"));

      expect(readTabNames()).toEqual(["Untitled", "bank.main"]);
      expect(read().map(({ name }) => name)).toEqual(["Logo"]);
      expect(Object.keys(useExportStore.getState().settings.read)).toEqual(["Logo"]);
      expect(findWork(useTabsStore.getState().tabs[0]?.id ?? "")?.exported.settings.read).toEqual({});
      expect(useDialogStore.getState().dialog).toBeNull();
    });

    it("should be laid over what the settings lay a new project over, for the server they say", () => {
      useSettingsStore.getState().setEditor({ server: EPawnTarget.SAMP, background: { kind: EBackground.PICTURE, color: 0x112233FF, scene: "desert" } });

      for (const file of ["bank.pwn", null]) {
        useImportStore.getState().take("x;", file);
        importAsProject(readScript("Logo = TextDrawCreate(1.0, 2.0, \"a\");"));

        expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.SAMP);
        expect(useViewStore.getState().background).toMatchObject({ kind: EBackground.PICTURE, scene: "desert" });
      }
    });

    it("should be called what any new one is when the code came from no file, and open none for code that creates nothing", () => {
      fill([createTextDraw({ id: "a", name: "Old" })]);
      importAsProject(readScript("main() {}"));

      expect(readTabNames()).toHaveLength(1);

      importAsProject(readScript("Logo = TextDrawCreate(1.0, 2.0, \"a\");"));

      expect(readTabNames()).toEqual(["Untitled", "Untitled 2"]);
    });
  });
});
