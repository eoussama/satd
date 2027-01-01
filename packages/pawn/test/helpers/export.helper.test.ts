import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type { IPawnDefine } from "../../src/types/define.type.ts";
import type { TPawnExportInit } from "../../src/types/export.type.ts";
import type { IPawnIssue } from "../../src/types/issue.type.ts";

import { encodeText } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont, EIssueCode, EScope, ESeverity, validateTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { MAX_LINE_LENGTH } from "../../src/consts/export.const.ts";
import { PAWN_NATIVES, SETTER_NAMES, SETTER_ORDER } from "../../src/consts/native.const.ts";
import { EAccentStyle } from "../../src/enums/accent-style.enum.ts";
import { EPawnArgument } from "../../src/enums/argument.enum.ts";
import { EColorStyle } from "../../src/enums/color-style.enum.ts";
import { EFloatStyle } from "../../src/enums/float-style.enum.ts";
import { EPawnIssueCode } from "../../src/enums/issue-code.enum.ts";
import { ELineEnding } from "../../src/enums/line-ending.enum.ts";
import { EPawnProperty } from "../../src/enums/property.enum.ts";
import { ESetterPolicy } from "../../src/enums/setter-policy.enum.ts";
import { EPawnTarget } from "../../src/enums/target.enum.ts";
import { EVariableShape } from "../../src/enums/variable-shape.enum.ts";
import { exportPawn } from "../../src/helpers/export.helper.ts";
import { importPawn } from "../../src/helpers/import.helper.ts";
import { isPawnName } from "../../src/helpers/name.helper.ts";
import { parseString } from "../../src/helpers/string.helper.ts";
import { findPartners } from "../../src/helpers/syntax.helper.ts";
import { tokenize } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * Make a TextDraw named after its id
 *
 * @param id - The id and the name of the TextDraw
 * @param init - Whatever differs from the defaults
 * @returns The TextDraw
 */
function make(id: string, init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id, name: id, ...init });
}

/**
 * @description
 * Export TextDraws and give the lines of the code, without the empty one the last line ending leaves
 *
 * @param textdraws - The TextDraws to export
 * @param init - Whatever differs from the default options
 * @returns The lines of the code
 */
function lines(textdraws: ReadonlyArray<ITextDraw>, init: TPawnExportInit = {}): Array<string> {
  return exportPawn(textdraws, init).code.split("\n").slice(0, -1);
}

/**
 * @description
 * The score of the scripting reference's example, the same per-player TextDraw written for each server
 */
const SCORE = make("score", {
  scope: EScope.PLAYER,
  text: "Score",
  position: { x: 320, y: 400 },
  letterSize: { x: 0.3, y: 1.2 },
  textSize: { x: 20, y: 200 },
  alignment: EAlignment.CENTER,
  color: 0xFFFFFFFF,
  useBox: true,
  boxColor: 0x00000080,
  shadow: 0,
  outline: 1,
});

/**
 * @description
 * The setters the reference's example writes out, in its order
 */
const WRITTEN_OUT = [
  EPawnProperty.LETTER_SIZE,
  EPawnProperty.TEXT_SIZE,
  EPawnProperty.ALIGNMENT,
  EPawnProperty.COLOR,
  EPawnProperty.USE_BOX,
  EPawnProperty.BOX_COLOR,
  EPawnProperty.SHADOW,
  EPawnProperty.OUTLINE,
  EPawnProperty.BACKGROUND_COLOR,
  EPawnProperty.FONT,
  EPawnProperty.PROPORTIONAL,
];

describe("exportPawn", () => {
  describe("the two targets", () => {
    const options: TPawnExportInit = { variables: EVariableShape.ARRAY, playerArray: "hud", explicit: { score: WRITTEN_OUT, other: [] }, unknownDefaults: false };
    const textdraws = [SCORE, make("other", { scope: EScope.PLAYER })];

    it("should write the reference's example for the SA-MP includes, and nothing after its twelve setters", () => {
      expect(lines(textdraws, { ...options, target: EPawnTarget.SAMP }).slice(0, 15)).toEqual([
        "new PlayerText:hud[MAX_PLAYERS][2];",
        "",
        "hud[playerid][0] = CreatePlayerTextDraw(playerid, 320.0, 400.0, \"Score\");",
        "PlayerTextDrawLetterSize(playerid, hud[playerid][0], 0.3, 1.2);",
        "PlayerTextDrawTextSize(playerid, hud[playerid][0], 20.0, 200.0);",
        "PlayerTextDrawAlignment(playerid, hud[playerid][0], 2);",
        "PlayerTextDrawColor(playerid, hud[playerid][0], 0xFFFFFFFF);",
        "PlayerTextDrawUseBox(playerid, hud[playerid][0], 1);",
        "PlayerTextDrawBoxColor(playerid, hud[playerid][0], 0x00000080);",
        "PlayerTextDrawSetShadow(playerid, hud[playerid][0], 0);",
        "PlayerTextDrawSetOutline(playerid, hud[playerid][0], 1);",
        "PlayerTextDrawBackgroundColor(playerid, hud[playerid][0], 0x000000FF);",
        "PlayerTextDrawFont(playerid, hud[playerid][0], 1);",
        "PlayerTextDrawSetProportional(playerid, hud[playerid][0], 1);",
        "",
      ]);
    });

    it("should write the example for SA-MP with one setter more when nothing else is asked, the one its default is not known for", () => {
      const written = lines(textdraws, { ...options, target: EPawnTarget.SAMP, unknownDefaults: true });

      expect(written.slice(14, 16)).toEqual(["PlayerTextDrawSetSelectable(playerid, hud[playerid][0], 0);", ""]);
      expect(written.filter((_, index) => index !== 14).slice(0, 15)).toEqual(lines(textdraws, { ...options, target: EPawnTarget.SAMP }).slice(0, 15));
    });

    it("should write the reference's example for open.mp, where seven of the twelve calls differ", () => {
      const samp = lines(textdraws, { ...options, target: EPawnTarget.SAMP }).slice(2, 14);
      const openMp = lines(textdraws, { ...options, target: EPawnTarget.OPEN_MP }).slice(2, 14);

      expect(openMp).toEqual([
        "hud[playerid][0] = CreatePlayerTextDraw(playerid, 320.0, 400.0, \"Score\");",
        "PlayerTextDrawLetterSize(playerid, hud[playerid][0], 0.3, 1.2);",
        "PlayerTextDrawTextSize(playerid, hud[playerid][0], 20.0, 200.0);",
        "PlayerTextDrawAlignment(playerid, hud[playerid][0], TEXT_DRAW_ALIGN_CENTER);",
        "PlayerTextDrawColour(playerid, hud[playerid][0], 0xFFFFFFFF);",
        "PlayerTextDrawUseBox(playerid, hud[playerid][0], true);",
        "PlayerTextDrawBoxColour(playerid, hud[playerid][0], 0x00000080);",
        "PlayerTextDrawSetShadow(playerid, hud[playerid][0], 0);",
        "PlayerTextDrawSetOutline(playerid, hud[playerid][0], 1);",
        "PlayerTextDrawBackgroundColour(playerid, hud[playerid][0], 0x000000FF);",
        "PlayerTextDrawFont(playerid, hud[playerid][0], TEXT_DRAW_FONT_1);",
        "PlayerTextDrawSetProportional(playerid, hud[playerid][0], true);",
      ]);
      expect(openMp.filter((line, index) => line !== samp[index])).toHaveLength(7);
    });

    it("should leave out the three setters of the example whose value is the engine's default, and no other", () => {
      const all = lines([SCORE], { explicit: { score: WRITTEN_OUT } });
      const changed = lines([SCORE]);

      expect(all.filter(line => !changed.includes(line)).map(line => /^\w+/.exec(line)?.[0])).toEqual([
        "PlayerTextDrawBackgroundColour",
        "PlayerTextDrawFont",
        "PlayerTextDrawSetProportional",
      ]);
    });

    it("should write for open.mp when no target is asked for", () => {
      expect(exportPawn([SCORE]).code).toBe(exportPawn([SCORE], { target: EPawnTarget.OPEN_MP }).code);
    });

    it("should call only functions the target has, under names its compiler keeps whole", () => {
      const textdraws = [make("a", { font: EFont.PREVIEW }), make("b", { scope: EScope.PLAYER, font: EFont.PREVIEW })];
      const called = (target: "samp" | "open.mp"): Array<string> => [...exportPawn(textdraws, { target, setters: ESetterPolicy.ALL, functions: true }).code.matchAll(/\b(\w*TextDraw\w*)\(/g)].map(match => match[1] ?? "").filter(name => !/^(?:Create|Show|Hide)(?:Global|Player)TextDraws$/.test(name));

      expect(called(EPawnTarget.SAMP).every(name => name in PAWN_NATIVES && name.length <= 31 && !/Colour|SetPos/.test(name))).toBe(true);
      expect(called(EPawnTarget.OPEN_MP).every(name => name in PAWN_NATIVES && !/Color|VehCol/.test(name))).toBe(true);
      expect(called(EPawnTarget.OPEN_MP)).toContain("PlayerTextDrawSetPreviewVehicleColours");
      expect(called(EPawnTarget.SAMP)).toContain("PlayerTextDrawSetPreviewVehCol");
    });
  });

  describe("the long names", () => {
    const textdraws = [make("a", { font: EFont.PREVIEW }), make("b", { scope: EScope.PLAYER, font: EFont.PREVIEW })];
    const called = (init: TPawnExportInit): Array<string> => [...exportPawn(textdraws, { setters: ESetterPolicy.ALL, ...init }).code.matchAll(/\b(\w*TextDraw\w*)\(/g)].map(match => match[1] ?? "");

    it("should be written for open.mp when nothing else is asked, for the vehicle colors of a model preview alone", () => {
      const names = called({ target: EPawnTarget.OPEN_MP });

      expect(names.filter(name => name.length > 31)).toEqual(["TextDrawSetPreviewVehicleColours", "PlayerTextDrawSetPreviewVehicleColours"]);
      expect(names).toEqual(called({ target: EPawnTarget.OPEN_MP, longNames: true }));
    });

    it("should give way to the short name a compiler that keeps 31 characters has, when they are not asked for", () => {
      const names = called({ target: EPawnTarget.OPEN_MP, longNames: false });

      expect(names.filter(name => name.length > 31)).toEqual([]);
      expect(names.every(name => name in PAWN_NATIVES)).toBe(true);
      expect(names).toContain("TextDrawSetPreviewVehCol");
      expect(names).toContain("PlayerTextDrawSetPreviewVehCol");
      expect(names).toEqual(called({ target: EPawnTarget.OPEN_MP }).map(name => name.replace("VehicleColours", "VehCol")));
    });

    it("should change no other name of open.mp, which keeps its own spellings", () => {
      const names = called({ target: EPawnTarget.OPEN_MP, longNames: false });

      expect(names).toContain("TextDrawColour");
      expect(names).toContain("PlayerTextDrawBackgroundColour");
      expect(names.filter(name => /Color/.test(name))).toEqual([]);
    });

    it("should change nothing but the name: the arguments stay as open.mp takes them", () => {
      const car = make("car", { font: EFont.PREVIEW, preview: { model: 411, vehicleColors: [3, 6] }, selectable: true });

      expect(exportPawn([car], { longNames: false }).code).toBe(exportPawn([car]).code.replace("TextDrawSetPreviewVehicleColours(car, 3, 6);", "TextDrawSetPreviewVehCol(car, 3, 6);"));
      expect(exportPawn([car], { longNames: false }).code).toContain("TextDrawSetPreviewVehCol(car, 3, 6);");
      expect(exportPawn([car], { longNames: false }).code).toContain("TextDrawSetSelectable(car, true);");
    });

    it("should not matter to SA-MP, which has the short name alone", () => {
      expect(called({ target: EPawnTarget.SAMP, longNames: true })).toEqual(called({ target: EPawnTarget.SAMP, longNames: false }));
      expect(called({ target: EPawnTarget.SAMP, longNames: true }).filter(name => name.length > 31)).toEqual([]);
    });
  });

  describe("what SA-MP's defaults are not known for", () => {
    const samp: TPawnExportInit = { target: EPawnTarget.SAMP };

    it("should be written out for SA-MP when nothing else is asked: whether a text can be clicked, whatever it is", () => {
      expect(lines([make("td")], samp).slice(2)).toEqual([
        "td = TextDrawCreate(0.0, 0.0, \"_\");",
        "TextDrawSetSelectable(td, 0);",
      ]);
      expect(lines([make("td", { selectable: true })], samp).slice(2)).toEqual([
        "td = TextDrawCreate(0.0, 0.0, \"_\");",
        "TextDrawSetSelectable(td, 1);",
      ]);
    });

    it("should be written out for a sprite, which reads whether it can be clicked and nothing of a model preview", () => {
      expect(lines([make("td", { font: EFont.SPRITE, text: "hud:radar_impound", preview: { model: 411 } })], samp).slice(2)).toEqual([
        "td = TextDrawCreate(0.0, 0.0, \"hud:radar_impound\");",
        "TextDrawFont(td, 4);",
        "TextDrawSetSelectable(td, 0);",
      ]);
    });

    it("should be written out for a model preview, which reads all of them, its values being the defaults or not", () => {
      expect(lines([make("td", { font: EFont.PREVIEW })], samp).slice(2)).toEqual([
        "td = TextDrawCreate(0.0, 0.0, \"_\");",
        "TextDrawFont(td, 5);",
        "TextDrawSetSelectable(td, 0);",
        "TextDrawSetPreviewModel(td, 0);",
        "TextDrawSetPreviewRot(td, 0.0, 0.0, 0.0, 1.0);",
        "TextDrawSetPreviewVehCol(td, -1, -1);",
      ]);
      expect(lines([make("td", { font: EFont.PREVIEW, preview: { model: 411, zoom: 1.5, vehicleColors: [3, 6] } })], samp).slice(4)).toEqual([
        "TextDrawSetSelectable(td, 0);",
        "TextDrawSetPreviewModel(td, 411);",
        "TextDrawSetPreviewRot(td, 0.0, 0.0, 0.0, 1.5);",
        "TextDrawSetPreviewVehCol(td, 3, 6);",
      ]);
    });

    it("should not bring out a setter whose default SA-MP is known to share", () => {
      const code = exportPawn([make("a"), make("b", { scope: EScope.PLAYER, font: EFont.PREVIEW })], samp).code;

      expect(code).not.toMatch(/LetterSize|TextSize|Alignment|Color|UseBox|SetShadow|SetOutline|SetProportional/);
    });

    it("should be left out like any other setter at its default, when they are not asked for", () => {
      const quiet: TPawnExportInit = { ...samp, unknownDefaults: false };

      expect(lines([make("td")], quiet).slice(2)).toEqual(["td = TextDrawCreate(0.0, 0.0, \"_\");"]);
      expect(lines([make("td", { font: EFont.PREVIEW })], quiet).slice(2)).toEqual(["td = TextDrawCreate(0.0, 0.0, \"_\");", "TextDrawFont(td, 5);"]);
      expect(lines([make("td", { selectable: true, font: EFont.PREVIEW, preview: { model: 411 } })], quiet).slice(4)).toEqual(["TextDrawSetSelectable(td, 1);", "TextDrawSetPreviewModel(td, 411);"]);
    });

    it("should change nothing of what is written for open.mp, whose defaults are the ones the model holds", () => {
      const textdraws = [make("a"), make("b", { font: EFont.SPRITE, text: "hud:radar_impound" }), make("c", { scope: EScope.PLAYER, font: EFont.PREVIEW })];

      expect(exportPawn(textdraws, { unknownDefaults: true }).code).toBe(exportPawn(textdraws, { unknownDefaults: false }).code);
      expect(exportPawn(textdraws).code).not.toMatch(/SetSelectable|Preview/);
    });

    it("should write each of them once and in its place, also when it is asked for by name or all setters are", () => {
      const preview = make("td", { font: EFont.PREVIEW });
      const named = lines([preview], { ...samp, explicit: { td: [EPawnProperty.PREVIEW_MODEL, EPawnProperty.SELECTABLE] } }).slice(3);

      expect(named).toEqual([
        "TextDrawSetPreviewModel(td, 0);",
        "TextDrawSetSelectable(td, 0);",
        "TextDrawFont(td, 5);",
        "TextDrawSetPreviewRot(td, 0.0, 0.0, 0.0, 1.0);",
        "TextDrawSetPreviewVehCol(td, -1, -1);",
      ]);
      expect(lines([preview], { ...samp, setters: ESetterPolicy.ALL })).toEqual(lines([preview], { ...samp, setters: ESetterPolicy.ALL, unknownDefaults: false }));
    });
  });

  describe("the setters", () => {
    it("should write nothing but the create for a TextDraw that has the engine's defaults", () => {
      expect(lines([make("td", { text: "Hello", position: { x: 10, y: 20 } })])).toEqual([
        "new Text:td;",
        "",
        "td = TextDrawCreate(10.0, 20.0, \"Hello\");",
      ]);
    });

    it("should write a setter whose value is 0 or false when that is not the engine's default", () => {
      const code = exportPawn([make("td", { shadow: 0, proportional: false, textSize: { x: 0, y: 0 }, color: 0, backgroundColor: 0, boxColor: 0, letterSize: { x: 0, y: 0 } })]).code;

      expect(code).toContain("TextDrawSetShadow(td, 0);");
      expect(code).toContain("TextDrawSetProportional(td, false);");
      expect(code).toContain("TextDrawTextSize(td, 0.0, 0.0);");
      expect(code).toContain("TextDrawColour(td, 0x00000000);");
      expect(code).toContain("TextDrawBackgroundColour(td, 0x00000000);");
      expect(code).toContain("TextDrawBoxColour(td, 0x00000000);");
      expect(code).toContain("TextDrawLetterSize(td, 0.0, 0.0);");
    });

    it("should leave out a setter whose value is 0 or false when that is the engine's default", () => {
      const code = exportPawn([make("td", { outline: 0, useBox: false, selectable: false })]).code;

      expect(code).not.toMatch(/SetOutline|UseBox|SetSelectable/);
    });

    it("should take a float for the default when it is the same float32, however it was typed", () => {
      expect(exportPawn([make("td", { letterSize: { x: Math.fround(0.48), y: Math.fround(1.12) } })]).code).not.toContain("LetterSize");
      expect(exportPawn([{ ...make("td"), letterSize: { x: 0.48, y: 1.12 } }]).code).not.toContain("LetterSize");
      expect(exportPawn([{ ...make("td"), letterSize: { x: 0.4800000001, y: 1.12 } }]).code).not.toContain("LetterSize");
      expect(exportPawn([make("td", { letterSize: { x: 0.479999, y: 1.12 } })]).code).toContain("TextDrawLetterSize(td, 0.479999, 1.12);");
    });

    it("should write a setter when one of its two values differs", () => {
      expect(exportPawn([make("td", { letterSize: { x: 0.48, y: 2 } })]).code).toContain("TextDrawLetterSize(td, 0.48, 2.0);");
      expect(exportPawn([make("td", { preview: { zoom: 2 }, font: EFont.PREVIEW })]).code).toContain("TextDrawSetPreviewRot(td, 0.0, 0.0, 0.0, 2.0);");
    });

    it("should write the setters in the usual order", () => {
      const code = lines([make("td", { selectable: true, proportional: false, font: EFont.MENU, backgroundColor: 1, outline: 1, shadow: 1, boxColor: 1, useBox: true, color: 1, alignment: EAlignment.RIGHT, textSize: { x: 1, y: 1 }, letterSize: { x: 1, y: 1 } })]);

      expect(code.slice(3).map(line => /^TextDraw(\w+)/.exec(line)?.[1])).toEqual([
        "LetterSize",
        "TextSize",
        "Alignment",
        "Colour",
        "UseBox",
        "BoxColour",
        "SetShadow",
        "SetOutline",
        "BackgroundColour",
        "Font",
        "SetProportional",
        "SetSelectable",
      ]);
    });

    it("should write every setter there is when all are asked for, in the usual order, whatever the font and the values", () => {
      expect(lines([make("td")], { setters: ESetterPolicy.ALL }).slice(3)).toEqual([
        "TextDrawLetterSize(td, 0.48, 1.12);",
        "TextDrawTextSize(td, 1280.0, 1280.0);",
        "TextDrawAlignment(td, TEXT_DRAW_ALIGN_LEFT);",
        "TextDrawColour(td, 0xE1E1E1FF);",
        "TextDrawUseBox(td, false);",
        "TextDrawBoxColour(td, 0x80808080);",
        "TextDrawSetShadow(td, 2);",
        "TextDrawSetOutline(td, 0);",
        "TextDrawBackgroundColour(td, 0x000000FF);",
        "TextDrawFont(td, TEXT_DRAW_FONT_1);",
        "TextDrawSetProportional(td, true);",
        "TextDrawSetSelectable(td, false);",
        "TextDrawSetPreviewModel(td, 0);",
        "TextDrawSetPreviewRot(td, 0.0, 0.0, 0.0, 1.0);",
        "TextDrawSetPreviewVehicleColours(td, -1, -1);",
      ]);

      for (const font of Object.values(EFont)) {
        for (const target of Object.values(EPawnTarget)) {
          expect(lines([make("td", { font })], { setters: ESetterPolicy.ALL, target }).slice(3).map(line => /^TextDraw(\w+)/.exec(line)?.[1])).toEqual(SETTER_ORDER.map(property => SETTER_NAMES[target][property]));
        }
      }
    });

    it("should write what the game does not read of a kind when all are asked for, such as the shadow of a sprite", () => {
      const sprite = make("td", { font: EFont.SPRITE, text: "hud:radar_impound", shadow: 0, preview: { model: 411 } });

      expect(exportPawn([sprite]).code).not.toMatch(/SetShadow|SetPreviewModel/);
      expect(exportPawn([sprite], { setters: ESetterPolicy.ALL }).code).toContain("TextDrawSetShadow(td, 0);");
      expect(exportPawn([sprite], { setters: ESetterPolicy.ALL }).code).toContain("TextDrawSetPreviewModel(td, 411);");
    });

    it("should write for a sprite only what the game reads of one, unless all are asked for", () => {
      const sprite = make("td", { font: EFont.SPRITE, text: "hud:radar_impound", textSize: { x: 16, y: 16 }, color: 5, selectable: true, letterSize: { x: 1, y: 1 }, useBox: true, shadow: 0, outline: 2, alignment: EAlignment.CENTER, proportional: false, backgroundColor: 5, boxColor: 5, preview: { model: 411, zoom: 2, vehicleColors: [1, 1] } });

      expect(lines([sprite]).slice(2)).toEqual([
        "td = TextDrawCreate(0.0, 0.0, \"hud:radar_impound\");",
        "TextDrawTextSize(td, 16.0, 16.0);",
        "TextDrawColour(td, 0x00000005);",
        "TextDrawFont(td, TEXT_DRAW_FONT_SPRITE_DRAW);",
        "TextDrawSetSelectable(td, true);",
      ]);
    });

    it("should write for a model preview what the game reads of one, its three own setters last", () => {
      const preview = make("td", { font: EFont.PREVIEW, textSize: { x: 16, y: 16 }, color: 5, backgroundColor: 5, selectable: true, useBox: true, shadow: 0, preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 1.5, vehicleColors: [3, 6] } });

      expect(lines([preview]).slice(2)).toEqual([
        "td = TextDrawCreate(0.0, 0.0, \"_\");",
        "TextDrawTextSize(td, 16.0, 16.0);",
        "TextDrawColour(td, 0x00000005);",
        "TextDrawBackgroundColour(td, 0x00000005);",
        "TextDrawFont(td, TEXT_DRAW_FONT_MODEL_PREVIEW);",
        "TextDrawSetSelectable(td, true);",
        "TextDrawSetPreviewModel(td, 411);",
        "TextDrawSetPreviewRot(td, -16.0, 0.0, -55.0, 1.5);",
        "TextDrawSetPreviewVehicleColours(td, 3, 6);",
      ]);
    });

    it("should leave the preview setters of a text out even when their values are not the defaults", () => {
      expect(exportPawn([make("td", { preview: { model: 411, zoom: 2, vehicleColors: [1, 1] } })]).code).not.toContain("Preview");
    });

    it("should write the text size of a selectable TextDraw that has no box", () => {
      const code = exportPawn([make("td", { selectable: true, textSize: { x: 100, y: 20 } })]).code;

      expect(code).toContain("TextDrawTextSize(td, 100.0, 20.0);");
      expect(code).toContain("TextDrawSetSelectable(td, true);");
      expect(code).not.toContain("UseBox");
    });
  });

  describe("the setters asked for by name", () => {
    it("should write them first and in the order given, whatever their values and the kind", () => {
      const sprite = make("td", { font: EFont.SPRITE, textSize: { x: 16, y: 16 } });
      const explicit = { td: [EPawnProperty.FONT, EPawnProperty.LETTER_SIZE, EPawnProperty.PREVIEW_MODEL] };

      expect(lines([sprite], { explicit }).slice(3)).toEqual([
        "TextDrawFont(td, TEXT_DRAW_FONT_SPRITE_DRAW);",
        "TextDrawLetterSize(td, 0.48, 1.12);",
        "TextDrawSetPreviewModel(td, 0);",
        "TextDrawTextSize(td, 16.0, 16.0);",
      ]);
    });

    it("should write a setter once, however often it is asked for", () => {
      const code = lines([make("td")], { explicit: { td: [EPawnProperty.FONT, EPawnProperty.FONT] } });

      expect(code.filter(line => line.includes("TextDrawFont"))).toHaveLength(1);
    });

    it("should pass over what is not a property, and over the ids of other TextDraws", () => {
      const explicit = { td: ["nonsense" as "font"], other: [EPawnProperty.FONT] };

      expect(lines([make("td")], { explicit })).toEqual(["new Text:td;", "", "td = TextDrawCreate(0.0, 0.0, \"_\");"]);
    });
  });

  describe("the arguments written as they are given", () => {
    it("should write the text given in the place of the value", () => {
      const verbatim = { td: { [EPawnArgument.X]: "HUD_X + 12.0", [EPawnArgument.TEXT]: "GetTitle(playerid)", [EPawnArgument.LETTER_WIDTH]: "0.479999" } };

      expect(lines([make("td", { position: { x: 1, y: 2 } })], { verbatim }).slice(2)).toEqual([
        "td = TextDrawCreate(HUD_X + 12.0, 2.0, GetTitle(playerid));",
        "TextDrawLetterSize(td, 0.479999, 1.12);",
      ]);
    });

    it("should write the setter of such an argument even when the kind does not read it", () => {
      const verbatim = { td: { [EPawnArgument.PREVIEW_MODEL]: "modelid" } };

      expect(lines([make("td")], { verbatim })[3]).toBe("TextDrawSetPreviewModel(td, modelid);");
    });

    it("should report nothing of a value it does not write", () => {
      const verbatim = { td: { [EPawnArgument.TEXT]: "title", [EPawnArgument.X]: "x", [EPawnArgument.SHADOW]: "size" } };
      const textdraw = make("td", { text: "日本", position: { x: Number.NaN, y: 0 }, shadow: 1.5 });

      expect(exportPawn([textdraw], { verbatim }).issues).toEqual([]);
    });
  });

  describe("a text with format arguments after it", () => {
    const issuesOf = (text: string, target: "open.mp" | "samp"): ReadonlyArray<IPawnIssue> => exportPawn([make("td")], { target, verbatim: { td: { [EPawnArgument.TEXT]: text } } }).issues;

    it("should be written as it is given for SA-MP, which takes none, and told of", () => {
      const { code, issues } = exportPawn([make("td", { scope: EScope.PLAYER })], { target: EPawnTarget.SAMP, verbatim: { td: { [EPawnArgument.TEXT]: "\"Score: %d\", GetScore(playerid)" } } });

      expect(code).toContain("td[playerid] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"Score: %d\", GetScore(playerid));");
      expect(issues).toEqual([{
        code: EPawnIssueCode.FORMAT_ARGUMENTS,
        severity: ESeverity.ERROR,
        textdrawId: "td",
        range: null,
        message: "The text has format arguments after it, which only open.mp takes: \"Score: %d\", GetScore(playerid). A script for SA-MP fills the text in with format first, and passes what comes of it.",
      }]);
    });

    it("should not be told of for open.mp, which fills the text in", () => {
      expect(issuesOf("\"Score: %d\", score", EPawnTarget.OPEN_MP)).toEqual([]);
    });

    it("should not be seen in a text that is one argument, whatever commas it holds", () => {
      for (const text of ["\"one, two\"", "GetTitle(playerid, 3)", "titles[id][E_TITLE, 0]", "\"a\" /* b, c */ \"d\"", "title"]) {
        expect(issuesOf(text, EPawnTarget.SAMP), text).toEqual([]);
      }
    });

    it("should come from code that was read, which keeps the arguments with the text", () => {
      const [read] = importPawn("td = TextDrawCreate(1.0, 2.0, \"%d of %d\", current, GetTotal(1, 2));").textdraws;
      const verbatim = { td: read?.verbatim ?? {} };

      expect(exportPawn([make("td")], { target: EPawnTarget.SAMP, verbatim }).issues.map(issue => issue.code)).toEqual([EPawnIssueCode.FORMAT_ARGUMENTS]);
      expect(exportPawn([make("td")], { target: EPawnTarget.OPEN_MP, verbatim }).issues).toEqual([]);
    });
  });

  describe("the variables", () => {
    const textdraws = [make("gBox"), make("pScore", { scope: EScope.PLAYER }), make("gLogo"), make("pName", { scope: EScope.PLAYER })];

    it("should give each TextDraw a variable of its own, one for each player for a per-player one", () => {
      const code = lines(textdraws);

      expect(code.slice(0, 5)).toEqual([
        "new Text:gBox;",
        "new PlayerText:pScore[MAX_PLAYERS];",
        "new Text:gLogo;",
        "new PlayerText:pName[MAX_PLAYERS];",
        "",
      ]);
      expect(code.filter(line => line.includes("Create"))).toEqual([
        "gBox = TextDrawCreate(0.0, 0.0, \"_\");",
        "pScore[playerid] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"_\");",
        "gLogo = TextDrawCreate(0.0, 0.0, \"_\");",
        "pName[playerid] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"_\");",
      ]);
    });

    it("should keep the TextDraws of each scope in an array when asked to, numbered in their order", () => {
      const code = lines(textdraws, { variables: EVariableShape.ARRAY, globalArray: "Text_Global", playerArray: "Text_Player" });

      expect(code.slice(0, 3)).toEqual([
        "new Text:Text_Global[2];",
        "new PlayerText:Text_Player[MAX_PLAYERS][2];",
        "",
      ]);
      expect(code.filter(line => line.includes("Create"))).toEqual([
        "Text_Global[0] = TextDrawCreate(0.0, 0.0, \"_\");",
        "Text_Player[playerid][0] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"_\");",
        "Text_Global[1] = TextDrawCreate(0.0, 0.0, \"_\");",
        "Text_Player[playerid][1] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"_\");",
      ]);
    });

    it("should declare only the array of a scope that has a TextDraw", () => {
      expect(lines([make("a")], { variables: EVariableShape.ARRAY })[0]).toBe("new Text:GlobalTextDraws[1];");
      expect(lines([make("a")], { variables: EVariableShape.ARRAY })[1]).toBe("");
      expect(lines([make("a", { scope: EScope.PLAYER })], { variables: EVariableShape.ARRAY })[0]).toBe("new PlayerText:PlayerTextDraws[MAX_PLAYERS][1];");
    });

    it("should pass the handle to every setter", () => {
      const code = lines([make("a", { scope: EScope.PLAYER, shadow: 0, outline: 1 })], { variables: EVariableShape.ARRAY, playerArray: "hud" });

      expect(code.slice(3)).toEqual([
        "PlayerTextDrawSetShadow(playerid, hud[playerid][0], 0);",
        "PlayerTextDrawSetOutline(playerid, hud[playerid][0], 1);",
      ]);
    });

    it("should leave the declarations out when asked to", () => {
      expect(lines(textdraws, { declarations: false })[0]).toBe("gBox = TextDrawCreate(0.0, 0.0, \"_\");");
      expect(exportPawn(textdraws, { declarations: false }).code).not.toContain("new ");
    });

    it("should never declare an array under a name that starts with an at sign, which the compiler refuses as a public array", () => {
      const code = exportPawn(textdraws, { variables: EVariableShape.ARRAY, globalArray: "@hud", playerArray: "@hud" }).code;

      expect(code).toContain("new Text:_@hud[2];");
      expect(code).toContain("new PlayerText:_@hud_2[MAX_PLAYERS][2];");
    });

    it("should make the names of the arrays valid and tell them apart", () => {
      const code = exportPawn(textdraws, { variables: EVariableShape.ARRAY, globalArray: "my hud", playerArray: "my_hud" }).code;

      expect(code).toContain("new Text:my_hud[2];");
      expect(code).toContain("new PlayerText:my_hud_2[MAX_PLAYERS][2];");
    });
  });

  describe("the variables of a script", () => {
    /**
     * @description
     * Read a script and write its TextDraws under the names it has for them
     *
     * @param source - The code
     * @param init - Whatever else differs from the default options
     * @returns What was read, and what was written
     */
    const rewrite = (source: string, init: TPawnExportInit = {}): { textdraws: Array<ITextDraw>; options: TPawnExportInit; written: ReturnType<typeof exportPawn> } => {
      const read = importPawn(source).textdraws;
      const textdraws = read.map(({ textdraw }) => textdraw);
      const options: TPawnExportInit = {
        variables: EVariableShape.SCRIPT,
        homes: Object.fromEntries(read.map(({ home, textdraw }) => [textdraw.id, home])),
        verbatim: Object.fromEntries(read.map(({ textdraw, verbatim }) => [textdraw.id, verbatim])),
        ...init,
      };

      return { textdraws, options, written: exportPawn(textdraws, options) };
    };

    const SHOP = [
      "new Text:g_Shop[SHOP_SIZE], PlayerText:cardTD[MAX_PLAYERS][12];",
      "new Info[MAX_PLAYERS][E_INFO];",
      "cardTD[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");",
      "PlayerTextDrawFont(playerid, cardTD[playerid][0], 2);",
      "g_Shop[i] = TextDrawCreate(1.0, 2.0, \"B\");",
      "Info[playerid][pMoney] = CreatePlayerTextDraw(playerid, X + 4.0, 2.0, \"C\");",
      "gLogo = TextDrawCreate(1.0, 2.0, \"D\");",
    ].join("\n");

    it("should be what the script has, each with its own declaration, once for each variable", () => {
      const { textdraws, options, written: { code } } = rewrite(SHOP);

      expect(code.split("\n").slice(0, 7)).toEqual([
        "new PlayerText:cardTD[MAX_PLAYERS][12];",
        "new Text:g_Shop[SHOP_SIZE];",
        "new Info[MAX_PLAYERS][E_INFO];",
        "new Text:gLogo;",
        "",
        "cardTD[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");",
        "PlayerTextDrawFont(playerid, cardTD[playerid][0], TEXT_DRAW_FONT_2);",
      ]);
      expect(importPawn(code).textdraws.map(({ handle }) => handle.text)).toEqual(["cardTD[playerid][0]", "g_Shop[i]", "Info[playerid][pMoney]", "gLogo"]);
      expect(importPawn(code).textdraws.map(({ textdraw }) => textdraw)).toEqual(textdraws);
      expect(lines(textdraws, { ...options, declarations: false })[0]).toBe("cardTD[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");");
    });

    it("should tell the names the code has from its script alone, once each, and not those it declares or the package knows", () => {
      expect(rewrite(SHOP).written.names).toEqual(["SHOP_SIZE", "E_INFO", "i", "pMoney", "X"]);
      expect(rewrite(SHOP, { declarations: false }).written.names).toEqual(["i", "pMoney", "X"]);
      expect(rewrite("td = TextDrawCreate(1.0, GetY(TEXT_DRAW_FONT_1, MAX_PLAYERS), \"A\");").written.names).toEqual(["GetY"]);
      expect(exportPawn([make("a")]).names).toEqual([]);
      expect(exportPawn([make("a")], { verbatim: { a: { [EPawnArgument.X]: "HUD_X + a" } } }).names).toEqual(["HUD_X"]);
    });

    it("should write a variable with two colons in its name as the script does, tell of what stands before them, and keep the name it is for free", () => {
      const { options, textdraws, written: { code, names } } = rewrite("new Text:JB::Logo;\nJB::Logo = TextDrawCreate(1.0, 2.0, \"A\");");

      expect(code).toBe("new Text:JB::Logo;\n\nJB::Logo = TextDrawCreate(1.0, 2.0, \"A\");\n");
      expect(names).toEqual(["JB::"]);
      expect(exportPawn([...textdraws, make("JB_Logo")], options).code).toContain("new Text:JB_Logo_2;");
    });

    it("should give what is added no name an argument of the script goes by", () => {
      const { textdraws, options } = rewrite("new Text:td;\ntd = TextDrawCreate(HUD_X, 2.0, \"A\");");

      expect(exportPawn([...textdraws, make("HUD_X")], options).code).toContain("new Text:HUD_X_2;");
    });

    it("should tell of a variable the code that was read does not declare, whether it is declared here or left to the script", () => {
      const source = "gLogo = TextDrawCreate(1.0, 2.0, \"A\");\ngBox[1] = TextDrawCreate(1.0, 2.0, \"B\");\nhud[E_CLOCK] = TextDrawCreate(1.0, 2.0, \"C\");";
      const { code, issues } = rewrite(source).written;

      expect(code.split("\n").slice(0, 3)).toEqual(["new Text:gLogo;", "new Text:gBox[2];", ""]);
      expect(issues.map(issue => [issue.code, issue.textdrawId, issue.message])).toEqual([
        [EPawnIssueCode.UNDECLARED_VARIABLE, null, "Declared here, since the code that was read does not: gLogo and gBox. Take that out where the script does so elsewhere."],
        [EPawnIssueCode.UNDECLARED_VARIABLE, null, "Left to the script to declare: hud. The code that was read does not, and nothing tells how."],
      ]);
      expect(rewrite(source, { declarations: false }).written.issues).toEqual([]);
      expect(rewrite("a = TextDrawCreate(1.0, 2.0, \"A\");").written.issues[0]?.message).toContain("does not: a. Take");
      expect(rewrite(Array.from({ length: 9 }, (_, index) => `t${index} = TextDrawCreate(1.0, 2.0, "A");`).join("\n")).written.issues[0]?.message).toContain("does not: t0, t1, t2, t3 and 5 more. Take");
    });

    it("should declare a variable with what the script gives it, over as many lines, each with the ending that is asked for", () => {
      const { options, textdraws, written: { code, places } } = rewrite("new Text:td[2] =\n{\n\tText:-1,\n\t...\n};\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");", { lineEnding: ELineEnding.CRLF });

      expect(code).toBe("new Text:td[2] =\r\n{\r\n\tText:-1,\r\n\t...\r\n};\r\n\r\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");\r\n");
      expect(places.map(({ lines: place }) => place)).toEqual([{ start: 6, end: 7 }]);
      expect(importPawn(code).textdraws.map(({ home }) => home)).toEqual(Object.values(options.homes ?? {}));
      expect(importPawn(code).textdraws.map(({ textdraw }) => textdraw)).toEqual(textdraws);
    });

    it("should create for the player the script creates for, and set for the one it sets for", () => {
      const { code } = rewrite("new PlayerText:td[MAX_PLAYERS];\ntd[0] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, td[playerid], 2);").written;

      expect(code).toContain("td[0] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, td[playerid], TEXT_DRAW_FONT_2);");
    });

    describe("in functions", () => {
      const functions = { functions: true, functionName: "Hud" };

      it("should give the player the name the script has for it, so that its arguments still name it", () => {
        const { code, names } = rewrite("new PlayerText:td[MAX_PLAYERS][2];\ntd[id][0] = CreatePlayerTextDraw(id, GetX(id), 2.0, \"A\");", functions).written;

        expect(code).toContain("stock CreatePlayerHud(id)\n{\n\ttd[id][0] = CreatePlayerTextDraw(id, GetX(id), 2.0, \"A\");\n");
        expect(code).toContain("stock ShowPlayerHud(id)\n{\n\tPlayerTextDrawShow(id, td[id][0]);\n}");
        expect(names).toEqual(["GetX"]);
      });

      it("should give every TextDraw the one player the functions have, where the script has several names for it", () => {
        const { code } = rewrite("new PlayerText:td[MAX_PLAYERS][3];\ntd[id][0] = CreatePlayerTextDraw(id, 1.0, 2.0, \"A\");\ntd[pid][1] = CreatePlayerTextDraw(pid, 1.0, 2.0, \"B\");\ntd[pid][2] = CreatePlayerTextDraw(0, 1.0, 2.0, \"C\");\nPlayerTextDrawFont(pid, td[pid][2], 2);", functions).written;

        expect(code).toContain("stock CreatePlayerHud(playerid)");
        expect(code).toContain("\ttd[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");");
        expect(code).toContain("\ttd[playerid][1] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");");
        expect(code).toContain("\ttd[playerid][2] = CreatePlayerTextDraw(0, 1.0, 2.0, \"C\");\n\tPlayerTextDrawFont(playerid, td[playerid][2], TEXT_DRAW_FONT_2);");
        expect(code).toContain("\tPlayerTextDrawHide(playerid, td[playerid][2]);");
      });

      it("should give the player to the function that creates the global ones where the script keeps one for each player", () => {
        const { code } = rewrite("new Text:speed[MAX_PLAYERS];\nspeed[playerid] = TextDrawCreate(1.0, 2.0, \"A\");", functions).written;

        expect(code).toContain("stock CreateGlobalHud(playerid)\n{\n\tspeed[playerid] = TextDrawCreate(1.0, 2.0, \"A\");\n}");
        expect(rewrite("td = TextDrawCreate(1.0, 2.0, GetName(playerid));", functions).written.code).toContain("stock CreateGlobalHud(playerid)");
        expect(rewrite("td = TextDrawCreate(1.0, 2.0, \"playerid\");", functions).written.code).toContain("stock CreateGlobalHud()");
        expect(rewrite("speed[playerid] = TextDrawCreate(1.0, 2.0, \"A\");\ntd[id] = CreatePlayerTextDraw(id, 1.0, 2.0, \"B\");", functions).written.code).toContain("stock CreatePlayerHud(playerid)\n{\n\ttd[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");");
      });

      it("should tell of the usual name of the player where the functions have another for it", () => {
        expect(rewrite("td[id] = CreatePlayerTextDraw(id, 1.0, GetY(playerid), \"A\");", functions).written.names).toEqual(["GetY", "playerid"]);
        expect(rewrite("td[playerid] = CreatePlayerTextDraw(playerid, 1.0, GetY(playerid), \"A\");", functions).written.names).toEqual(["GetY"]);
      });

      describe("where the script has the name of a function for something else", () => {
        /**
         * @description
         * List the names of the functions some code has, and what is told of a name that was changed
         *
         * @param written - What was written
         * @returns The functions, and what is told
         */
        const tell = (written: ReturnType<typeof exportPawn>): readonly [names: Array<string>, told: Array<string>] => [
          Array.from(written.code.matchAll(/^stock (\w+)\(/gm), ([, name = ""]) => name),
          written.issues.filter(({ code }) => code === EPawnIssueCode.NAME_CHANGED).map(({ message }) => message),
        ];

        it("should give the function a number, tell of it, and leave the variable of the script as it is", () => {
          const { written } = rewrite("new Text:CreateGlobalHud;\nCreateGlobalHud = TextDrawCreate(1.0, 2.0, \"A\");", functions);

          expect(tell(written)).toEqual([["CreateGlobalHud_2", "ShowGlobalHud", "HideGlobalHud"], ["The function CreateGlobalHud is written as CreateGlobalHud_2, since the code has that name already."]]);
          expect(written.code).toContain("new Text:CreateGlobalHud;\n\nstock CreateGlobalHud_2()\n{\n\tCreateGlobalHud = TextDrawCreate(1.0, 2.0, \"A\");\n}");
          expect(written.names).toEqual([]);
        });

        it("should take the first number that is free, in 31 characters, for an array, an index and an argument alike", () => {
          const source = [
            "new PlayerText:ShowPlayerHud[MAX_PLAYERS][2], PlayerText:ShowPlayerHud_2[MAX_PLAYERS];",
            "ShowPlayerHud[playerid][0] = CreatePlayerTextDraw(playerid, HidePlayerHud + 1.0, 2.0, \"A\");",
            "ShowPlayerHud_2[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");",
            "Hud[playerid][CreatePlayerHud] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"C\");",
          ].join("\n");
          const long = "CreateGlobalmy_very_long_speedo";

          expect(tell(rewrite(source, functions).written)[0]).toEqual(["CreatePlayerHud_2", "ShowPlayerHud_3", "HidePlayerHud_2"]);
          expect(tell(rewrite(`new Text:${long};\n${long} = TextDrawCreate(1.0, 2.0, "A");`, { functions: true, functionName: "my very long speedometer name" }).written)[0]?.[0]).toBe("CreateGlobalmy_very_long_spee_2");
        });

        it("should tell of no function that is not written, nor of any without functions", () => {
          const source = "new Text:CreatePlayerHud;\nCreatePlayerHud = TextDrawCreate(1.0, 2.0, \"A\");";

          expect(tell(rewrite(source, functions).written)).toEqual([["CreateGlobalHud", "ShowGlobalHud", "HideGlobalHud"], []]);
          expect(tell(rewrite(source.replaceAll("CreatePlayerHud", "CreateGlobalHud")).written)).toEqual([[], []]);
        });

        it("should give way to no variable of the script that the code does not have, as where the TextDraws are in an array", () => {
          const source = "new Text:CreateGlobalHud;\nCreateGlobalHud = TextDrawCreate(1.0, 2.0, \"A\");";

          expect(tell(rewrite(source, { ...functions, variables: EVariableShape.ARRAY }).written)).toEqual([["CreateGlobalHud", "ShowGlobalHud", "HideGlobalHud"], []]);
        });

        it("should give the functions of a script that was written here the names they have there, since they take their place", () => {
          const design = [make("logo"), make("CreateGlobalHud"), make("clock", { scope: EScope.PLAYER }), make("HidePlayerHud", { scope: EScope.PLAYER })];
          const scripts = [
            ...[EVariableShape.NAMED, EVariableShape.ARRAY].map(variables => exportPawn(design, { ...functions, variables }).code),
            rewrite("new Text:CreateGlobalHud;\nCreateGlobalHud = TextDrawCreate(ShowGlobalHud + 1.0, 2.0, \"A\");", functions).written.code,
          ];

          for (const script of scripts) {
            const { written } = rewrite(script, functions);

            expect(written.code).toBe(script);
          }

          expect(scripts.slice(0, 2).map(script => tell(rewrite(script, functions).written)[1])).toEqual([[], []]);
        });

        it("should have a TextDraw that was added give way to the function, as before", () => {
          const { options, textdraws } = rewrite("new Text:td;\ntd = TextDrawCreate(1.0, 2.0, \"A\");", functions);
          const written = exportPawn([...textdraws, make("CreateGlobalHud")], options);

          expect(tell(written)).toEqual([["CreateGlobalHud", "ShowGlobalHud", "HideGlobalHud"], []]);
          expect(written.code).toContain("new Text:CreateGlobalHud_2;");
        });
      });

      it("should show and hide what a variable holds once, where the script creates two TextDraws in it", () => {
        const { code } = rewrite("new Text:td;\ntd = TextDrawCreate(1.0, 2.0, \"A\");\ntd = TextDrawCreate(1.0, 2.0, \"B\");", functions).written;

        expect(code.match(/TextDrawCreate/g)).toHaveLength(2);
        expect(code.match(/TextDrawShowForPlayer/g)).toHaveLength(1);
      });
    });

    it("should give a part of a design what it has when all of it is written", () => {
      const { textdraws, options } = rewrite("new Text:td[3];\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");");
      const [first, second] = [make("first"), make("second")];
      const design = [...textdraws, first, second];

      expect(lines([second], { ...options, design })).toEqual(["new Text:td[3];", "", "td[2] = TextDrawCreate(0.0, 0.0, \"_\");"]);
      expect(lines([second], { ...options, design: textdraws })).toEqual(["new Text:td[3];", "", "td[1] = TextDrawCreate(0.0, 0.0, \"_\");"]);
      expect(exportPawn([second], { ...options, design }).issues.map(issue => issue.textdrawId)).toEqual(["second"]);
    });

    it("should be the names of the TextDraws while none of them was read from a script", () => {
      const design = [make("a"), make("b", { scope: EScope.PLAYER })];

      expect(exportPawn(design, { variables: EVariableShape.SCRIPT })).toEqual(exportPawn(design));
      expect(exportPawn(design, { variables: EVariableShape.SCRIPT, homes: rewrite("td = TextDrawCreate(1.0, 2.0, \"A\");").options.homes ?? {} })).toEqual(exportPawn(design));
    });
  });

  describe("the names", () => {
    it("should keep a name that is a valid symbol of its own", () => {
      expect(exportPawn([make("gLogo"), make("Textdraw0")]).issues).toEqual([]);
    });

    it("should change a name that is not a valid symbol, and tell of it", () => {
      const { code, issues } = exportPawn([createTextDraw({ id: "a", name: "my hud" }), createTextDraw({ id: "b", name: "9lives" }), createTextDraw({ id: "c", name: "" })]);

      expect(code).toContain("new Text:my_hud;");
      expect(code).toContain("new Text:_9lives;");
      expect(code).toContain("new Text:TextDraw;");
      expect(issues).toEqual([
        { code: EPawnIssueCode.NAME_CHANGED, severity: ESeverity.WARNING, textdrawId: "a", range: null, message: "\"my hud\" is not a name a Pawn variable can have here. It is exported as my_hud." },
        { code: EPawnIssueCode.NAME_CHANGED, severity: ESeverity.WARNING, textdrawId: "b", range: null, message: "\"9lives\" is not a name a Pawn variable can have here. It is exported as _9lives." },
        { code: EPawnIssueCode.NAME_CHANGED, severity: ESeverity.WARNING, textdrawId: "c", range: null, message: "\"\" is not a name a Pawn variable can have here. It is exported as TextDraw." },
      ]);
    });

    it("should number a name that a TextDraw before it has", () => {
      const { code, issues } = exportPawn([createTextDraw({ id: "a", name: "hud" }), createTextDraw({ id: "b", name: "hud" })]);

      expect(code).toContain("hud_2 = TextDrawCreate");
      expect(issues.map(issue => issue.textdrawId)).toEqual(["b"]);
    });

    it("should keep clear of the names the code around it uses", () => {
      const names = ["playerid", "MAX_PLAYERS", "TextDrawCreate", "TEXT_DRAW_FONT_1", "CreateGlobalHud"];
      const { code, issues } = exportPawn(names.map((name, index) => createTextDraw({ id: String(index), name })), { functions: true, functionName: "Hud" });

      expect(issues).toHaveLength(5);

      for (const name of names) {
        expect(code).toContain(`new Text:${name}_2;`);
      }
    });

    it("should change a name the compiler has a use for already, a word or a constant of its own, and tell of it", () => {
      const names = ["new", "true", "false", "debug", "cellmax", "EOS"];
      const { code, issues } = exportPawn(names.map((name, index) => createTextDraw({ id: String(index), name })));

      expect(issues.map(issue => issue.code)).toEqual(names.map(() => EPawnIssueCode.NAME_CHANGED));
      expect(issues[3]?.message).toBe("\"debug\" is not a name a Pawn variable can have here. It is exported as debug_.");

      for (const name of names) {
        expect(code).toContain(`new Text:${name}_;`);
        expect(code).toContain(`${name}_ = TextDrawCreate(`);
      }
    });

    it("should change a name that starts with an at sign, which would make a public variable of it and of a per-player one an array the compiler refuses", () => {
      const { code, issues } = exportPawn([createTextDraw({ id: "a", name: "@hud" }), createTextDraw({ id: "b", name: "@row", scope: EScope.PLAYER })]);

      expect(code).toContain("new Text:_@hud;");
      expect(code).toContain("new PlayerText:_@row[MAX_PLAYERS];");
      expect(code).toContain("_@row[playerid] = CreatePlayerTextDraw(playerid, ");
      expect(code).not.toMatch(/:@/);
      expect(issues).toEqual([
        { code: EPawnIssueCode.NAME_CHANGED, severity: ESeverity.WARNING, textdrawId: "a", range: null, message: "\"@hud\" is not a name a Pawn variable can have here. It is exported as _@hud." },
        { code: EPawnIssueCode.NAME_CHANGED, severity: ESeverity.WARNING, textdrawId: "b", range: null, message: "\"@row\" is not a name a Pawn variable can have here. It is exported as _@row." },
      ]);
    });

    it("should change no name the model has nothing to say about, and every name it refuses", () => {
      const names = ["gLogo", "my hud", "_", "__", "@a", "a@", "9", "true", "a".repeat(31), "a".repeat(32), ""];

      for (const name of names) {
        const textdraw = createTextDraw({ id: "a", name });
        const isRefused = validateTextDraw(textdraw).some(issue => issue.code === EIssueCode.INVALID_NAME);

        expect(exportPawn([textdraw]).issues.some(issue => issue.code === EPawnIssueCode.NAME_CHANGED)).toBe(isRefused);
      }
    });

    it("should leave a name the functions would take alone when there are no functions", () => {
      expect(exportPawn([make("CreateGlobalTextDraws")]).issues).toEqual([]);
    });

    it("should not tell of a name when the TextDraws are kept in arrays", () => {
      expect(exportPawn([createTextDraw({ id: "a", name: "my hud" })], { variables: EVariableShape.ARRAY }).issues).toEqual([]);
    });

    it("should always declare valid symbols", () => {
      const names = ["", " ", "a b", "new", "1", "_", "ñ", "a".repeat(40), "a".repeat(40), "x", "x"];
      const { code } = exportPawn(names.map((name, index) => createTextDraw({ id: String(index), name })));
      const declared = [...code.matchAll(/new Text:(\S+);/g)].map(match => match[1] ?? "");

      expect(declared).toHaveLength(11);
      expect(new Set(declared).size).toBe(11);
      expect(declared.every(isPawnName)).toBe(true);
    });
  });

  describe("the functions", () => {
    const textdraws = [make("gBox", { useBox: true }), make("pScore", { scope: EScope.PLAYER }), make("gLogo")];

    it("should wrap the TextDraws of each scope in three functions, the global ones first", () => {
      expect(lines(textdraws, { functions: true })).toEqual([
        "new Text:gBox;",
        "new PlayerText:pScore[MAX_PLAYERS];",
        "new Text:gLogo;",
        "",
        "stock CreateGlobalTextDraws()",
        "{",
        "\tgBox = TextDrawCreate(0.0, 0.0, \"_\");",
        "\tTextDrawUseBox(gBox, true);",
        "",
        "\tgLogo = TextDrawCreate(0.0, 0.0, \"_\");",
        "}",
        "",
        "stock ShowGlobalTextDraws(playerid)",
        "{",
        "\tTextDrawShowForPlayer(playerid, gBox);",
        "\tTextDrawShowForPlayer(playerid, gLogo);",
        "}",
        "",
        "stock HideGlobalTextDraws(playerid)",
        "{",
        "\tTextDrawHideForPlayer(playerid, gBox);",
        "\tTextDrawHideForPlayer(playerid, gLogo);",
        "}",
        "",
        "stock CreatePlayerTextDraws(playerid)",
        "{",
        "\tpScore[playerid] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"_\");",
        "}",
        "",
        "stock ShowPlayerTextDraws(playerid)",
        "{",
        "\tPlayerTextDrawShow(playerid, pScore[playerid]);",
        "}",
        "",
        "stock HidePlayerTextDraws(playerid)",
        "{",
        "\tPlayerTextDrawHide(playerid, pScore[playerid]);",
        "}",
      ]);
    });

    it("should not create the global TextDraws in a function that takes a player", () => {
      expect(exportPawn(textdraws, { functions: true }).code).toContain("stock CreateGlobalTextDraws()\n");
    });

    it("should write no function for a scope that has no TextDraw", () => {
      const names = (scope: 0 | 1): Array<string> => [...exportPawn([make("a", { scope })], { functions: true }).code.matchAll(/stock (\w+)\(/g)].map(match => match[1] ?? "");

      expect(names(EScope.GLOBAL)).toEqual(["CreateGlobalTextDraws", "ShowGlobalTextDraws", "HideGlobalTextDraws"]);
      expect(names(EScope.PLAYER)).toEqual(["CreatePlayerTextDraws", "ShowPlayerTextDraws", "HidePlayerTextDraws"]);
    });

    it("should name the functions after what is asked", () => {
      const code = exportPawn(textdraws, { functions: true, functionName: "Hud" }).code;

      for (const name of ["CreateGlobalHud()", "ShowGlobalHud(playerid)", "HideGlobalHud(playerid)", "CreatePlayerHud(playerid)", "ShowPlayerHud(playerid)", "HidePlayerHud(playerid)"]) {
        expect(code).toContain(`stock ${name}\n`);
      }
    });

    it("should make the names of the functions valid symbols of 31 characters at most", () => {
      const code = exportPawn(textdraws, { functions: true, functionName: "my very long speedometer name" }).code;
      const names = [...code.matchAll(/stock (\w+)\(/g)].map(match => match[1] ?? "");

      expect(names).toHaveLength(6);
      expect(names.every(isPawnName)).toBe(true);
      expect(names[0]).toBe("CreateGlobalmy_very_long_speedo");
    });

    it("should not name a function as what an argument that is written as it was goes by, whatever the variables are", () => {
      const verbatim = { a: { [EPawnArgument.X]: "CreateGlobalHud + 1.0" } };

      for (const variables of [EVariableShape.NAMED, EVariableShape.ARRAY]) {
        const { code, issues, names } = exportPawn([make("a")], { functions: true, functionName: "Hud", variables, verbatim });

        expect(code).toContain("stock CreateGlobalHud_2()\n");
        expect(names).toEqual(["CreateGlobalHud"]);
        expect(issues.map(({ code: about, message, textdrawId }) => [about, textdrawId, message])).toEqual([[EPawnIssueCode.NAME_CHANGED, null, "The function CreateGlobalHud is written as CreateGlobalHud_2, since the code has that name already."]]);
      }
    });

    it("should not name a function as one of the TextDraw functions is named", () => {
      const code = exportPawn(textdraws, { functions: true, functionName: "TextDraw" }).code;

      expect(code).toContain("stock CreatePlayerTextDraw_2(playerid)\n");
      expect(code).toContain("stock CreateGlobalTextDraw()\n");
    });

    it("should start the lines of a function with what is asked", () => {
      const code = lines([make("a")], { functions: true, indent: "    " });

      expect(code[4]).toBe("    a = TextDrawCreate(0.0, 0.0, \"_\");");
      expect(lines([make("a")], { indent: "    " })[2]).toBe("a = TextDrawCreate(0.0, 0.0, \"_\");");
    });
  });

  describe("the values", () => {
    it("should write every float with a point, in the style asked for", () => {
      const textdraw = make("td", { position: { x: 317.8, y: 80 }, letterSize: { x: 0.48, y: 1.8 } });

      expect(lines([textdraw])[2]).toBe("td = TextDrawCreate(317.8, 80.0, \"_\");");
      expect(lines([textdraw], { floatStyle: EFloatStyle.CLASSIC }).slice(2)).toEqual([
        "td = TextDrawCreate(317.799987, 80.000000, \"_\");",
        "TextDrawLetterSize(td, 0.479999, 1.799999);",
      ]);
      expect(lines([textdraw], { floatStyle: EFloatStyle.FIXED }).slice(2)).toEqual([
        "td = TextDrawCreate(317.800, 80.000, \"_\");",
        "TextDrawLetterSize(td, 0.480, 1.800);",
      ]);
      expect(lines([textdraw], { floatStyle: EFloatStyle.FIXED, decimals: 1 })[2]).toBe("td = TextDrawCreate(317.8, 80.0, \"_\");");
    });

    it("should write a color as 0xRRGGBBAA or as the signed number a cell holds", () => {
      const textdraw = make("td", { color: 0xFF0000FF, boxColor: 0xFFFFFFFF, backgroundColor: 0x00000096 });

      expect(lines([textdraw]).slice(3)).toEqual([
        "TextDrawColour(td, 0xFF0000FF);",
        "TextDrawBoxColour(td, 0xFFFFFFFF);",
        "TextDrawBackgroundColour(td, 0x00000096);",
      ]);
      expect(lines([textdraw], { colorStyle: EColorStyle.DECIMAL }).slice(3)).toEqual([
        "TextDrawColour(td, -16776961);",
        "TextDrawBoxColour(td, -1);",
        "TextDrawBackgroundColour(td, 150);",
      ]);
    });

    it("should write a switch as 1 and 0 for SA-MP and as true and false for open.mp", () => {
      const textdraw = make("td", { useBox: true, proportional: false });

      expect(lines([textdraw], { target: EPawnTarget.SAMP }).slice(3)).toEqual(["TextDrawUseBox(td, 1);", "TextDrawSetProportional(td, 0);", "TextDrawSetSelectable(td, 0);"]);
      expect(lines([textdraw]).slice(3)).toEqual(["TextDrawUseBox(td, true);", "TextDrawSetProportional(td, false);"]);
    });

    it("should write a font and an alignment as numbers for SA-MP and as named constants for open.mp", () => {
      for (const font of Object.values(EFont)) {
        expect(exportPawn([make("td", { font })], { target: EPawnTarget.SAMP, setters: ESetterPolicy.ALL }).code).toContain(`TextDrawFont(td, ${font});`);
      }

      expect(exportPawn([make("td", { font: EFont.GOTHIC })]).code).toContain("TextDrawFont(td, TEXT_DRAW_FONT_0);");
      expect(exportPawn([make("td", { font: EFont.PRICEDOWN })]).code).toContain("TextDrawFont(td, TEXT_DRAW_FONT_3);");
      expect(exportPawn([make("td", { alignment: EAlignment.RIGHT })]).code).toContain("TextDrawAlignment(td, TEXT_DRAW_ALIGN_RIGHT);");
      expect(exportPawn([make("td", { alignment: EAlignment.RIGHT })], { target: EPawnTarget.SAMP }).code).toContain("TextDrawAlignment(td, 3);");
    });

    it("should write whole numbers without a point, a negative one with its sign", () => {
      const textdraw = make("td", { font: EFont.PREVIEW, preview: { model: -1005, vehicleColors: [0, 126] }, shadow: -1 });

      expect(lines([textdraw], { explicit: { td: [EPawnProperty.SHADOW] } }).slice(3)).toEqual([
        "TextDrawSetShadow(td, -1);",
        "TextDrawFont(td, TEXT_DRAW_FONT_MODEL_PREVIEW);",
        "TextDrawSetPreviewModel(td, -1005);",
        "TextDrawSetPreviewVehicleColours(td, 0, 126);",
      ]);
    });
  });

  describe("the text", () => {
    it("should escape a quote and a backslash, and leave a percent sign and a tilde alone", () => {
      expect(lines([make("td", { text: "say \"hi\" \\ 50% ~r~" })])[2]).toBe("td = TextDrawCreate(0.0, 0.0, \"say \\\"hi\\\" \\\\ 50% ~r~\");");
    });

    it("should write an accented letter as the escape of the game's byte for it", () => {
      expect(lines([make("td", { text: "Camión ñ" })])[2]).toBe("td = TextDrawCreate(0.0, 0.0, \"Cami\\xA6;n \\xAE;\");");
    });

    it("should write an accented letter as the Windows-1252 character of that byte when asked to", () => {
      expect(lines([make("td", { text: "Camión ñ é" })], { accents: EAccentStyle.RAW })[2]).toBe("td = TextDrawCreate(0.0, 0.0, \"Cami¦n ® ž\");");
    });

    it("should write an inverted exclamation mark as the caret the game draws it from, with nothing to tell", () => {
      const { code, issues } = exportPawn([make("td", { text: "¡Hola!" })]);

      expect(code).toContain("td = TextDrawCreate(0.0, 0.0, \"^Hola!\");");
      expect(issues).toEqual([]);
    });

    it("should leave out a character the game has no byte for, as the layout does, and tell which", () => {
      const { code, issues } = exportPawn([make("td", { text: "São 日本 ã😀" })]);

      expect(code).toContain("\"So  \"");
      expect(issues).toEqual([{
        code: EPawnIssueCode.UNENCODABLE_CHARACTER,
        severity: ESeverity.ERROR,
        textdrawId: "td",
        range: null,
        message: "The game has no byte for \"ã\", \"日\", \"本\", \"😀\". Each is left out of what is written, as it is of what is drawn.",
      }]);
      expect(exportPawn([make("td", { text: "São" })]).issues[0]?.message).toBe("The game has no byte for \"ã\". It is left out of what is written, as it is of what is drawn.");
    });

    it("should write the bytes the fonts give a text, which are the ones the layout draws", () => {
      for (const text of ["¿Qué tal, señor?", "~y~Ça va, Füße & Æther: 100%", "¡Hola!", "say \"hi\" \\", "a\tb\u007F", "\uE0B0\uE0C8\uE0FF", "n\u00BA 1 \u00B4", "São 日本"]) {
        for (const accents of Object.values(EAccentStyle)) {
          const [, , create = ""] = lines([make("td", { text })], { accents });

          expect(parseString(create.slice(create.indexOf("\""), create.lastIndexOf("\"") + 1))).toEqual(encodeText(text).bytes);
        }
      }
    });

    it("should write a control character and a stand-in as the escape of its byte, with nothing to tell", () => {
      const { code, issues } = exportPawn([make("td", { text: "a\tb\uE0C8c\u007F" })]);

      expect(code).toContain("td = TextDrawCreate(0.0, 0.0, \"a\\x09;b\\xC8;c\\x7F;\");");
      expect(issues).toEqual([]);
    });
  });

  describe("the numbers no code can hold", () => {
    it("should write 0.0 for a float that is not finite, and tell of it", () => {
      const { code, issues } = exportPawn([make("td", { position: { x: Number.NaN, y: Number.POSITIVE_INFINITY } })]);

      expect(code).toContain("td = TextDrawCreate(0.0, 0.0, \"_\");");
      expect(issues.map(issue => [issue.code, issue.severity, issue.message])).toEqual([
        [EPawnIssueCode.INVALID_NUMBER, ESeverity.ERROR, "The value of position x is NaN, which no float can hold. It is written as 0.0."],
        [EPawnIssueCode.INVALID_NUMBER, ESeverity.ERROR, "The value of position y is Infinity, which no float can hold. It is written as 0.0."],
      ]);
    });

    it("should write 0.0 for a number that is too large for a float, and tell of it as it is", () => {
      const { code, issues } = exportPawn([{ ...make("td"), position: { x: 1e39, y: 0 } }]);

      expect(code).toContain("td = TextDrawCreate(0.0, 0.0, \"_\");");
      expect(issues.map(issue => issue.message)).toEqual(["The value of position x is 1e+39, which no float can hold. It is written as 0.0."]);
    });

    it("should write a whole number for one that is not, and tell of it", () => {
      const { code, issues } = exportPawn([make("td", { shadow: 1.5, outline: Number.NaN })], { explicit: { td: [EPawnProperty.SHADOW, EPawnProperty.OUTLINE] } });

      expect(code).toContain("TextDrawSetShadow(td, 1);");
      expect(code).toContain("TextDrawSetOutline(td, 0);");
      expect(issues.map(issue => issue.message)).toEqual([
        "The value of shadow is 1.5, which is not a whole number a cell can hold. It is written as 1.",
        "The value of outline is NaN, which is not a whole number a cell can hold. It is written as 0.",
      ]);
    });

    it("should write a color for a number that is not one, and tell of it", () => {
      const { code, issues } = exportPawn([make("td", { color: -1, boxColor: 0x1FFFFFFFF, backgroundColor: 0.5 })]);

      expect(code).toContain("TextDrawColour(td, 0xFFFFFFFF);");
      expect(code).toContain("TextDrawBoxColour(td, 0xFFFFFFFF);");
      expect(code).toContain("TextDrawBackgroundColour(td, 0x00000000);");
      expect(issues.map(issue => issue.message)).toEqual([
        "The value of color is -1, which is not a color. It is written as 0xFFFFFFFF.",
        "The value of box color is 8589934591, which is not a color. It is written as 0xFFFFFFFF.",
        "The value of background color is 0.5, which is not a color. It is written as 0x00000000.",
      ]);
    });
  });

  describe("what the game has none of", () => {
    const unknown = { ...make("td"), font: 9, alignment: 0 } as unknown as ITextDraw;

    it("should write the engine's default for a font or an alignment the game does not have, and tell of it", () => {
      const { code, issues } = exportPawn([unknown]);

      expect(code).toContain("TextDrawAlignment(td, TEXT_DRAW_ALIGN_LEFT);");
      expect(code).toContain("TextDrawFont(td, TEXT_DRAW_FONT_1);");
      expect(issues.map(issue => [issue.code, issue.severity, issue.message])).toEqual([
        [EPawnIssueCode.INVALID_NUMBER, ESeverity.ERROR, "The value of alignment is 0, which is not one the game has. It is written as TEXT_DRAW_ALIGN_LEFT."],
        [EPawnIssueCode.INVALID_NUMBER, ESeverity.ERROR, "The value of font is 9, which is not one the game has. It is written as TEXT_DRAW_FONT_1."],
      ]);
    });

    it("should write the same default as a number for SA-MP", () => {
      const { code, issues } = exportPawn([unknown], { target: EPawnTarget.SAMP });

      expect(code).toContain("TextDrawAlignment(td, 1);");
      expect(code).toContain("TextDrawFont(td, 1);");
      expect(issues.map(issue => issue.message)).toEqual([
        "The value of alignment is 0, which is not one the game has. It is written as 1.",
        "The value of font is 9, which is not one the game has. It is written as 1.",
      ]);
    });
  });

  describe("the floats a style does not hold", () => {
    const textdraw = make("td", { position: { x: 12.860364, y: 0.48 }, letterSize: { x: 0.3, y: 1.8 }, textSize: { x: 317.8, y: 0.123456789 } });

    it("should tell of nothing in the shortest style, which holds every float", () => {
      expect(exportPawn([textdraw]).issues).toEqual([]);
    });

    it("should tell which floats the classic six decimals read back as another float", () => {
      const { code, issues } = exportPawn([textdraw], { floatStyle: EFloatStyle.CLASSIC });

      expect(code).toContain("td = TextDrawCreate(12.860363, 0.479999, \"_\");");
      expect(code).toContain("TextDrawLetterSize(td, 0.300000, 1.799999);");
      expect(code).toContain("TextDrawTextSize(td, 317.799987, 0.123456);");
      expect(issues).toEqual([{
        code: EPawnIssueCode.INEXACT_FLOAT,
        severity: ESeverity.WARNING,
        textdrawId: "td",
        range: null,
        message: "The style its floats are written in does not hold position x, position y, letter size y, text size y: the compiler reads what is written as another float, next to the one meant. The shortest style holds every float.",
      }]);
    });

    it("should tell which floats a fixed count of decimals rounds away", () => {
      expect(exportPawn([textdraw], { floatStyle: EFloatStyle.FIXED, decimals: 3 }).issues.map(issue => issue.message)).toEqual([
        "The style its floats are written in does not hold position x, text size y: the compiler reads what is written as another float, next to the one meant. The shortest style holds every float.",
      ]);
      expect(exportPawn([textdraw], { floatStyle: EFloatStyle.FIXED, decimals: 9 }).issues).toEqual([]);
    });

    it("should tell of a negative float as of a positive one, and of no float that is written as it is given or is not finite", () => {
      const negative = make("td", { position: { x: -12.860364, y: Number.NaN }, letterSize: { x: 0.48, y: -1.8 } });
      const verbatim = { td: { [EPawnArgument.LETTER_HEIGHT]: "-1.799999" } };
      const { issues } = exportPawn([negative], { floatStyle: EFloatStyle.CLASSIC, verbatim });

      expect(issues.map(issue => [issue.code, issue.message.split(":")[0]])).toEqual([
        [EPawnIssueCode.INVALID_NUMBER, "The value of position y is NaN, which no float can hold. It is written as 0.000000."],
        [EPawnIssueCode.INEXACT_FLOAT, "The style its floats are written in does not hold position x, letter size x"],
      ]);
    });

    it("should tell of them after what is wrong with the create and before what is wrong with a setter", () => {
      const broken = make("td", { position: { x: Number.NaN, y: 0.29 }, shadow: 1.5, letterSize: { x: 0.29, y: 1.8 } });
      const { issues } = exportPawn([make("other", { outline: 0.5 }), broken], { floatStyle: EFloatStyle.CLASSIC });

      expect(issues.map(issue => [issue.textdrawId, issue.code])).toEqual([
        ["other", EPawnIssueCode.INVALID_NUMBER],
        ["td", EPawnIssueCode.INVALID_NUMBER],
        ["td", EPawnIssueCode.INEXACT_FLOAT],
        ["td", EPawnIssueCode.INVALID_NUMBER],
      ]);
      expect(issues[2]?.message).toContain("does not hold position y, letter size x, letter size y:");
    });

    it("should tell of the floats of the setters that are written only", () => {
      const sprite = make("td", { font: EFont.SPRITE, letterSize: { x: 0.29, y: 1.8 } });

      expect(exportPawn([sprite], { floatStyle: EFloatStyle.CLASSIC }).issues).toEqual([]);
    });
  });

  describe("the lines", () => {
    it("should end every line the way asked, the last one included", () => {
      const lf = exportPawn([make("td", { shadow: 0 })]).code;
      const crlf = exportPawn([make("td", { shadow: 0 })], { lineEnding: ELineEnding.CRLF }).code;

      expect(lf).toBe("new Text:td;\n\ntd = TextDrawCreate(0.0, 0.0, \"_\");\nTextDrawSetShadow(td, 0);\n");
      expect(crlf).toBe(lf.replaceAll("\n", "\r\n"));
    });

    it("should leave an empty line between two TextDraws and after the declarations", () => {
      expect(lines([make("a"), make("b")])).toEqual([
        "new Text:a;",
        "new Text:b;",
        "",
        "a = TextDrawCreate(0.0, 0.0, \"_\");",
        "",
        "b = TextDrawCreate(0.0, 0.0, \"_\");",
      ]);
    });

    it("should write no code for no TextDraw", () => {
      expect(exportPawn([])).toEqual({ code: "", places: [], names: [], defined: new Map(), issues: [] });
      expect(exportPawn([], { functions: true, variables: EVariableShape.ARRAY })).toEqual({ code: "", places: [], names: [], defined: new Map(), issues: [] });
    });

    it("should tell of a line longer than the compiler reads, which only a text longer than the game takes makes", () => {
      const long = make("td", { text: "é".repeat(820) });
      const { issues } = exportPawn([long, make("short")]);

      expect(issues).toEqual([{
        code: EPawnIssueCode.LINE_TOO_LONG,
        severity: ESeverity.ERROR,
        textdrawId: "td",
        range: null,
        message: "A line is 4134 characters long, and the compiler reads 4093 of a line at most. Fewer escapes in the text make it shorter.",
      }]);
      expect(exportPawn([long], { accents: EAccentStyle.RAW }).issues).toEqual([]);
      expect(exportPawn([make("td", { text: "é".repeat(799) })]).issues).toEqual([]);
    });

    it("should count what a line inside a function starts with", () => {
      const fits = make("td", { text: "a".repeat(MAX_LINE_LENGTH - "td = TextDrawCreate(0.0, 0.0, \"\");\n".length) });

      expect(exportPawn([fits]).issues).toEqual([]);
      expect(exportPawn([fits], { functions: true }).issues).toHaveLength(1);
    });

    it("should count the ending of a line, which the compiler reads with the line", () => {
      const fits = make("td", { text: "a".repeat(MAX_LINE_LENGTH - "td = TextDrawCreate(0.0, 0.0, \"\");\n".length) });
      const { code } = exportPawn([fits], { declarations: false });

      expect(code).toHaveLength(MAX_LINE_LENGTH);
      expect(exportPawn([fits], { lineEnding: ELineEnding.LF }).issues).toEqual([]);
      expect(exportPawn([fits], { lineEnding: ELineEnding.CRLF }).issues.map(issue => issue.message)).toEqual(["A line is 4093 characters long, and the compiler reads 4092 of a line at most. Fewer escapes in the text make it shorter."]);
    });
  });

  describe("the places", () => {
    const textdraws = [make("clock", { scope: EScope.PLAYER, outline: 1 }), make("logo", { text: "a\nb" }), make("score", { scope: EScope.PLAYER, shadow: 0 })];

    /**
     * @description
     * Export TextDraws and give the lines the export says are of each
     *
     * @param init - Whatever differs from the default options
     * @param given - The TextDraws to export
     * @returns The id of each TextDraw with its lines, in the order the export tells them
     */
    function placed(init: TPawnExportInit = {}, given: ReadonlyArray<ITextDraw> = textdraws): Array<[string, Array<string>]> {
      const { code, places } = exportPawn(given, init);
      const written = code.split(/\r\n|\r|\n/);

      return places.map(place => [place.textdrawId, written.slice(place.lines.start, place.lines.end)]);
    }

    const CLOCK = ["clock[playerid] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"_\");", "PlayerTextDrawSetOutline(playerid, clock[playerid], 1);"];
    const LOGO = ["logo = TextDrawCreate(0.0, 0.0, \"a\\x0A;b\");"];
    const SCORED = ["score[playerid] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"_\");", "PlayerTextDrawSetShadow(playerid, score[playerid], 0);"];

    it("should be the lines that create and set each TextDraw, in the order they are given in", () => {
      const expected = [["clock", CLOCK], ["logo", LOGO], ["score", SCORED]];

      expect(placed()).toEqual(expected);
      expect(placed({ declarations: false })).toEqual(expected);
      expect(placed({ lineEnding: ELineEnding.CRLF })).toEqual(expected);
      expect(exportPawn(textdraws).places).toEqual([
        { textdrawId: "clock", lines: { start: 4, end: 6 } },
        { textdrawId: "logo", lines: { start: 7, end: 8 } },
        { textdrawId: "score", lines: { start: 9, end: 11 } },
      ]);
    });

    it("should be the lines inside the functions that create, the global TextDraws first", () => {
      const indented = (written: ReadonlyArray<string>): Array<string> => written.map(line => `  ${line}`);

      expect(placed({ functions: true, indent: "  " })).toEqual([["logo", indented(LOGO)], ["clock", indented(CLOCK)], ["score", indented(SCORED)]]);
      expect(placed({ functions: true, indent: "  ", variables: EVariableShape.ARRAY }).map(([id, written]) => [id, written.length])).toEqual([["logo", 1], ["clock", 2], ["score", 2]]);
    });

    it("should count the lines an argument that is written as it is given runs over, whatever ends them", () => {
      const verbatim = { clock: { [EPawnArgument.X]: "HUD_X // left\n  + 5.0", [EPawnArgument.TEXT]: "\"a\"\r\n\r\n\"b\"" }, logo: { [EPawnArgument.Y]: "1.0 /*\r*/" } };

      expect(placed({ verbatim }).map(([id, written]) => [id, written.length])).toEqual([["clock", 5], ["logo", 2], ["score", 2]]);
      expect(placed({ verbatim })[2]).toEqual(["score", SCORED]);
      expect(placed({ verbatim, functions: true }).map(([, written]) => written[0]?.trim().split(" ")[0])).toEqual(["logo", "clock[playerid]", "score[playerid]"]);
    });

    it("should be one for each TextDraw, also when two have one id", () => {
      expect(placed({}, [make("a"), createTextDraw({ id: "a", name: "b" })])).toEqual([["a", ["a = TextDrawCreate(0.0, 0.0, \"_\");"]], ["a", ["b = TextDrawCreate(0.0, 0.0, \"_\");"]]]);
    });
  });

  it("should write statements that all end and brackets that all close, in every shape and for both targets", () => {
    const textdraws = [SCORE, make("box", { useBox: true, text: "a (b] {c \"d\"" }), make("car", { scope: EScope.PLAYER, font: EFont.PREVIEW, preview: { model: 411 } })];

    for (const target of Object.values(EPawnTarget)) {
      for (const variables of Object.values(EVariableShape)) {
        for (const functions of [true, false]) {
          const { code } = exportPawn(textdraws, { target, variables, functions, setters: ESetterPolicy.ALL });
          const { issues, tokens } = tokenize(code);
          const partners = findPartners(tokens);

          expect(issues).toEqual([]);
          expect(tokens.filter((token, index) => "()[]{}".includes(token.text) && token.kind === "punctuator" && partners[index] === -1)).toEqual([]);
          expect(code.split("\n").filter(line => !/^(?:.*;|stock \w+\((?:playerid)?\)|[{}])?$/.test(line))).toEqual([]);
        }
      }
    }
  });

  describe("the groups", () => {
    const groups = [{ id: "window", name: "Window", group: null }, { id: "buttons", name: "Buttons", group: "window" }, { id: "none", name: "", group: null }];
    const frame = make("frame", { group: "window" });
    const buy = make("buy", { group: "buttons" });
    const sell = make("sell", { group: "buttons" });
    const title = make("title", { group: "window", scope: EScope.PLAYER });
    const clock = make("clock");
    const all = [frame, buy, sell, title, clock];

    it("should write the name of a group over the first of what is in it, that of the group around it before it", () => {
      expect(lines([buy, sell, clock], { groups, declarations: false })).toEqual([
        "// Window",
        "// Buttons",
        "buy = TextDrawCreate(0.0, 0.0, \"_\");",
        "",
        "sell = TextDrawCreate(0.0, 0.0, \"_\");",
        "",
        "clock = TextDrawCreate(0.0, 0.0, \"_\");",
      ]);

      expect(lines(all, { groups, declarations: false }).filter(line => line.startsWith("//"))).toEqual(["// Window", "// Buttons"]);
    });

    it("should write it in each function that creates something of the group, with the indent of the function, and in no other", () => {
      const code = lines(all, { groups, functions: true });

      expect(code.filter(line => line.includes("//"))).toEqual(["\t// Window", "\t// Buttons", "\t// Window"]);
      expect(code[code.indexOf("stock CreatePlayerTextDraws(playerid)") + 2]).toBe("\t// Window");
    });

    it("should write the very same code without groups, with the comments off, and with them but for the comments", () => {
      for (const init of [{}, { functions: true }, { variables: EVariableShape.ARRAY }, { target: EPawnTarget.SAMP, setters: ESetterPolicy.ALL }]) {
        const plain = exportPawn(all.map(textdraw => ({ ...textdraw, group: null })), init);
        const grouped = exportPawn(all, { ...init, groups });

        expect(exportPawn(all, { ...init, groups, comments: false })).toEqual(plain);
        expect(grouped.code.split("\n").filter(line => !line.trimStart().startsWith("//")).join("\n")).toBe(plain.code);
        expect(grouped.issues).toEqual(plain.issues);
      }
    });

    it("should have the lines of a TextDraw begin at its call, under the comment", () => {
      const { code, places } = exportPawn(all, { groups });

      expect(places.map(({ lines: { start } }) => code.split("\n")[start])).toEqual(["frame", "buy", "sell", "title[playerid]", "clock"].map(handle => expect.stringMatching(new RegExp(`^${handle.replaceAll(/[[\]]/g, "\\$&")} = `))));
    });

    it("should be read back as the same TextDraws, whatever the names of the groups are", () => {
      for (const name of ["a\nnew Text:x;", "ends in \\", "*/ x /*", "\"", "#include <a>", "\u2028stock x() {}", "x".repeat(5000)]) {
        const { code, issues } = exportPawn(all, { groups: groups.map(group => ({ ...group, name })) });

        expect(issues).toEqual([]);
        expect(importPawn(code).textdraws.map(({ textdraw }) => textdraw.name)).toEqual(all.map(textdraw => textdraw.name));
        expect(importPawn(code).issues).toEqual([]);
      }
    });
  });

  describe("the colors that go by a name", () => {
    const defines: ReadonlyArray<IPawnDefine> = [
      { key: "a", name: "gold", value: 0xF2C14EFF, heading: "Los Santos" },
      { key: "b", name: "ink", value: 0x10141FFF, heading: "Los Santos" },
      { key: "c", name: "gold", value: 0xFFD700FF, heading: "Bank" },
      { key: "d", name: "GREY", value: 0xE1E1E1FF, heading: "Bank" },
    ];

    const named = {
      shop_back: { [EPawnArgument.BOX_COLOR]: { define: "b", alpha: 0xE0 } },
      shop_title: { [EPawnArgument.COLOR]: { define: "a" } },
    };

    const back = make("shop_back", { position: { x: 210, y: 130 }, useBox: true, boxColor: 0x10141FE0 });
    const title = make("shop_title", { position: { x: 320, y: 136 }, text: "Weapon shop", color: 0xF2C14EFF });
    const shop = [back, title];

    it("should have a #define line each above the code, under what they belong to, and be written by it", () => {
      expect(lines(shop, { defines, named })).toEqual([
        "// Los Santos",
        "#define TD_COLOR_GOLD 0xF2C14EFF",
        "#define TD_COLOR_INK 0x10141FFF",
        "",
        "new Text:shop_back;",
        "new Text:shop_title;",
        "",
        "shop_back = TextDrawCreate(210.0, 130.0, \"_\");",
        "TextDrawUseBox(shop_back, true);",
        "TextDrawBoxColour(shop_back, (TD_COLOR_INK & 0xFFFFFF00) | 0xE0);",
        "",
        "shop_title = TextDrawCreate(320.0, 136.0, \"Weapon shop\");",
        "TextDrawColour(shop_title, TD_COLOR_GOLD);",
      ]);
    });

    it("should be defined only where the code uses them, whatever else has a name", () => {
      expect(lines([title], { defines, named, design: shop }).filter(line => line.startsWith("#"))).toEqual(["#define TD_COLOR_GOLD 0xF2C14EFF"]);
      expect(exportPawn(shop, { defines }).code).toBe(exportPawn(shop).code);
      expect(exportPawn(shop, { named }).code).toBe(exportPawn(shop).code);
      expect(exportPawn(shop, { defines, named: { shop_title: { [EPawnArgument.COLOR]: { define: "gone" } }, elsewhere: named.shop_back } }).code).toBe(exportPawn(shop).code);
    });

    it("should be told by their keys under the names they have in the code, those it does not use left out", () => {
      expect([...exportPawn(shop, { defines, named }).defined]).toEqual([["a", "TD_COLOR_GOLD"], ["b", "TD_COLOR_INK"]]);
      expect([...exportPawn([title], { defines, named, taken: ["TD_COLOR_GOLD"] }).defined]).toEqual([["a", "TD_COLOR_GOLD_2"]]);
      expect(exportPawn(shop, { defines }).defined.size).toBe(0);
    });

    it("should have an empty line between those of two palettes, and have the name of the palette in the name two of them have", () => {
      const both = { shop_back: { [EPawnArgument.BOX_COLOR]: { define: "c" } }, shop_title: { [EPawnArgument.COLOR]: { define: "a" }, [EPawnArgument.BACKGROUND_COLOR]: { define: "d" } } };
      const code = lines(shop, { defines, named: both });

      expect(code.slice(0, 7)).toEqual(["// Los Santos", "#define TD_COLOR_LOS_SANTOS_GOLD 0xF2C14EFF", "", "// Bank", "#define TD_COLOR_BANK_GOLD 0xFFD700FF", "#define GREY 0xE1E1E1FF", ""]);
      expect(code.at(-1)).toBe("TextDrawBackgroundColour(shop_title, GREY);");
      expect(lines(shop, { defines, named: both, comments: false }).slice(0, 5)).toEqual(["#define TD_COLOR_LOS_SANTOS_GOLD 0xF2C14EFF", "#define TD_COLOR_BANK_GOLD 0xFFD700FF", "#define GREY 0xE1E1E1FF", "", "new Text:shop_back;"]);
    });

    it("should be written also where the color is what a TextDraw has before any setter, and only where the kind reads it", () => {
      const plain = make("plain", { font: EFont.SPRITE });
      const own = { plain: { [EPawnArgument.COLOR]: { define: "d" }, [EPawnArgument.BOX_COLOR]: { define: "a" } } };

      expect(lines([plain], { defines, named: own }).filter(line => /#|Colou?r/.test(line))).toEqual(["#define GREY 0xE1E1E1FF", "TextDrawColour(plain, GREY);"]);
      expect(lines([plain], { defines, named: own, setters: ESetterPolicy.ALL }).filter(line => line.startsWith("#"))).toEqual(["#define TD_COLOR_GOLD 0xF2C14EFF", "#define GREY 0xE1E1E1FF"]);
    });

    it("should be written with the name before what is given for the argument, and with that where there is none", () => {
      const verbatim = { shop_title: { [EPawnArgument.COLOR]: "gColor", [EPawnArgument.BOX_COLOR]: "gBox" } };

      expect(lines(shop, { defines, named, verbatim }).slice(-2)).toEqual(["TextDrawColour(shop_title, TD_COLOR_GOLD);", "TextDrawBoxColour(shop_title, gBox);"]);
    });

    it("should have the number in decimal in the #define line, and the alpha in hexadecimal all the same", () => {
      const code = lines(shop, { defines, named, colorStyle: EColorStyle.DECIMAL });

      expect(code.slice(1, 3)).toEqual(["#define TD_COLOR_GOLD -222212353", "#define TD_COLOR_INK 269754367"]);
      expect(code).toContain("TextDrawBoxColour(shop_back, (TD_COLOR_INK & 0xFFFFFF00) | 0xE0);");
    });

    it("should give way to a TextDraw of the design, an array, a function, a script and whatever else the code has, and tell of it", () => {
      const define = (init: TPawnExportInit, textdraws: ReadonlyArray<ITextDraw> = [title]): ReadonlyArray<string | undefined> => {
        const { code, issues } = exportPawn(textdraws, { defines, named, ...init });

        return [/#define (\w+)/.exec(code)?.[1], ...issues.map(({ message }) => message)];
      };

      const told = "gold of Los Santos is written as TD_COLOR_GOLD_2, since the code has the name TD_COLOR_GOLD already.";
      const taken = make("a", { name: "TD_COLOR_GOLD" });
      const home = { handle: "Hud[playerid][TD_COLOR_GOLD]", player: null, setter: null, players: [], declaration: null, turn: 0, isCopy: false, array: null };

      expect(define({})).toEqual(["TD_COLOR_GOLD"]);
      expect(define({}, [title, taken])).toEqual(["TD_COLOR_GOLD_2", told]);
      expect(define({ design: [taken, title] })).toEqual(["TD_COLOR_GOLD_2", told]);
      expect(define({ design: [taken, title], variables: EVariableShape.ARRAY })).toEqual(["TD_COLOR_GOLD_2", told]);
      expect(define({ variables: EVariableShape.ARRAY, globalArray: "TD_COLOR_GOLD" })).toEqual(["TD_COLOR_GOLD_2", told]);
      expect(define({ verbatim: { shop_title: { [EPawnArgument.X]: "TD_COLOR_GOLD + 1.0" } } })).toEqual(["TD_COLOR_GOLD_2", told]);
      expect(define({ homes: { elsewhere: home } })).toEqual(["TD_COLOR_GOLD_2", told]);
      expect(define({ taken: ["TD_COLOR_GOLD", "TD_COLOR_GOLD_2"] })).toEqual(["TD_COLOR_GOLD_3", told.replace("_2", "_3")]);
      // What the variable is called goes before what the color is.
      expect(lines([title, taken], { defines, named })).toContain("new Text:TD_COLOR_GOLD;");
    });

    it("should be told among nothing the code takes from its script, what that computes with them included", () => {
      expect(exportPawn(shop, { defines, named, verbatim: { shop_title: { [EPawnArgument.X]: "HUD_X" } } }).names).toEqual(["HUD_X"]);

      const verbatim = { shop_back: { [EPawnArgument.BACKGROUND_COLOR]: "Fade(COLOR_GOLD, 3)" } };
      const { code, issues, names } = exportPawn(shop, { defines: defines.map(define => define.key === "a" ? { ...define, origin: "COLOR_GOLD" } : define), named, verbatim });

      expect(names).toEqual(["Fade"]);
      expect(issues).toEqual([]);
      expect(code).toContain("#define COLOR_GOLD 0xF2C14EFF\n");
      expect(code).toContain("TextDrawBackgroundColour(shop_back, Fade(COLOR_GOLD, 3));");
      expect(code).toContain("TextDrawColour(shop_title, COLOR_GOLD);");
    });

    it("should tell of a number that is no color, once", () => {
      const { code, issues } = exportPawn(shop, { defines: [{ key: "a", name: "gold", value: -1, heading: "" }], named: { shop_title: named.shop_title, shop_back: { [EPawnArgument.COLOR]: { define: "a" } } } });

      expect(code.split("\n")[0]).toBe("#define TD_COLOR_GOLD 0xFFFFFFFF");
      expect(issues.map(({ code: about, message }) => [about, message])).toEqual([[EPawnIssueCode.INVALID_NUMBER, "The value of gold is -1, which is not a color. It is written as 0xFFFFFFFF."]]);
    });

    it("should be read back as the same TextDraws in every shape, and leave the lines of each where the export says they are", () => {
      const all = [...shop, make("clock", { scope: EScope.PLAYER, color: 0xFFD70005 })];
      const uses = { ...named, clock: { [EPawnArgument.COLOR]: { define: "c", alpha: 5 } } };

      for (const target of Object.values(EPawnTarget)) {
        for (const variables of [EVariableShape.NAMED, EVariableShape.ARRAY]) {
          for (const functions of [true, false]) {
            for (const colorStyle of Object.values(EColorStyle)) {
              for (const lineEnding of Object.values(ELineEnding)) {
                const init = { target, variables, functions, colorStyle, lineEnding };
                const { code, issues, places } = exportPawn(all, { ...init, defines, named: uses });
                const read = importPawn(code);

                expect(issues).toEqual([]);
                expect(read.issues).toEqual([]);
                expect(read.textdraws.map(({ textdraw: { color, boxColor, backgroundColor, scope } }) => [scope, color, boxColor, backgroundColor])).toEqual(all.map(({ color, boxColor, backgroundColor, scope }) => [scope, color, boxColor, backgroundColor]));
                expect(places.map(({ lines: { start } }) => /Create(?:Player)?TextDraw\(|TextDrawCreate\(/.test(code.split(lineEnding)[start] ?? ""))).toEqual([true, true, true]);
              }
            }
          }
        }
      }
    });
  });

  describe("the options", () => {
    it("should find nothing by the id of a TextDraw that is called as something every object has", () => {
      for (const id of ["constructor", "toString", "hasOwnProperty", "__proto__"]) {
        const textdraw = createTextDraw({ id, name: "td", shadow: 0 });

        expect(lines([textdraw]).slice(2)).toEqual(["td = TextDrawCreate(0.0, 0.0, \"_\");", "TextDrawSetShadow(td, 0);"]);
        expect(lines([textdraw], { explicit: {}, verbatim: {} })).toEqual(lines([textdraw]));
      }
    });

    it("should find what is given by such an id, in a plain object and in one that has nothing of its own", () => {
      const textdraw = createTextDraw({ id: "constructor", name: "td" });
      const explicit = { constructor: [EPawnProperty.FONT] };
      const verbatim = { constructor: { [EPawnArgument.X]: "HUD_X" } };
      const bare = <T extends object>(values: T): T => Object.assign(Object.create(null) as T, values);
      const expected = ["new Text:td;", "", "td = TextDrawCreate(HUD_X, 0.0, \"_\");", "TextDrawFont(td, TEXT_DRAW_FONT_1);"];

      expect(lines([textdraw], { explicit, verbatim })).toEqual(expected);
      expect(lines([textdraw], { explicit: bare(explicit), verbatim: bare(verbatim) })).toEqual(expected);
    });

    it("should take an option that is given as nothing for one that is not given", () => {
      const nothing = { target: undefined, indent: undefined, lineEnding: undefined, functions: undefined, explicit: undefined, verbatim: undefined, floatStyle: undefined };

      expect(exportPawn([SCORE], nothing).code).toBe(exportPawn([SCORE]).code);
      expect(exportPawn([SCORE], { functionName: undefined, functions: true }).code).toBe(exportPawn([SCORE], { functions: true }).code);
    });

    it("should write for open.mp when the target is neither of the two", () => {
      expect(exportPawn([SCORE], { target: "sa-mp 0.4" as "samp" }).code).toBe(exportPawn([SCORE]).code);
    });

    it("should start a line with blanks only, and end it with a line feed, alone or after a carriage return", () => {
      const odd = exportPawn([SCORE], { functions: true, indent: " \t// x ", lineEnding: ";\n" as "\n" }).code;

      expect(odd).toBe(exportPawn([SCORE], { functions: true, indent: " \t  " }).code);
    });

    it("should fall back on the shortest floats, hexadecimal colors, escapes, changed setters and named variables for a style it does not know", () => {
      const unknown = { floatStyle: "pretty" as "fixed", colorStyle: "css" as "hex", accents: "utf8" as "raw", setters: "some" as "all", variables: "struct" as "array" };

      expect(exportPawn([SCORE], unknown).code).toBe(exportPawn([SCORE]).code);
    });
  });

  it("should change nothing of what it is given", () => {
    const textdraws = Object.freeze([Object.freeze(SCORE)]);
    const init = Object.freeze({ explicit: Object.freeze({ score: Object.freeze([EPawnProperty.FONT]) }), verbatim: Object.freeze({ score: Object.freeze({ [EPawnArgument.X]: "x" }) }) });

    expect(() => exportPawn(textdraws, init)).not.toThrow();
  });
});
