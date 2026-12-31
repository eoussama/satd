import type { ITextDraw } from "@satd/model";

import type { IPawnImport, IPawnImported } from "../../src/types/import.type.ts";

import { decodeText, encodeText } from "@satd/fonts";
import { createTextDraw, DEFAULT_TEXTDRAW, EAlignment, EFont, EScope, ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EPawnArgument } from "../../src/enums/argument.enum.ts";
import { EPawnCall } from "../../src/enums/call.enum.ts";
import { EPawnIssueCode } from "../../src/enums/issue-code.enum.ts";
import { EPawnProperty } from "../../src/enums/property.enum.ts";
import { EPawnTarget } from "../../src/enums/target.enum.ts";
import { getArgumentValue } from "../../src/helpers/argument.helper.ts";
import { cellToFloat, floatToCell } from "../../src/helpers/cell.helper.ts";
import { toColorNames } from "../../src/helpers/define.helper.ts";
import { exportPawn } from "../../src/helpers/export.helper.ts";
import { importPawn } from "../../src/helpers/import.helper.ts";



/**
 * @description
 * Read code and give the first TextDraw it creates, with where it stands
 *
 * @param source - The code
 * @returns The first TextDraw that was read
 */
function first(source: string): IPawnImported {
  const [imported] = importPawn(source).textdraws;

  if (imported === undefined) {
    throw new Error("The code creates no TextDraw.");
  }

  return imported;
}

/**
 * @description
 * Read code and give the first TextDraw it creates
 *
 * @param source - The code
 * @returns The TextDraw
 */
function read(source: string): ITextDraw {
  return first(source).textdraw;
}

/**
 * @description
 * Read code and give the codes of its issues
 *
 * @param source - The code
 * @returns The code of each issue, in order
 */
function codes(source: string): Array<string> {
  return importPawn(source).issues.map(issue => issue.code);
}

/**
 * @description
 * Read code and give what each issue points at
 *
 * @param source - The code
 * @returns The code of each issue with the stretch of code it is about
 */
function pointed(source: string): Array<[string, string]> {
  return importPawn(source).issues.map(issue => [issue.code, source.slice(issue.range?.start, issue.range?.end)]);
}

describe("importPawn", () => {
  describe("creations", () => {
    it("should read a global TextDraw with the engine's defaults for what is not set", () => {
      expect(importPawn("gLogo = TextDrawCreate(320.0, 240.0, \"Hello\");")).toEqual({
        textdraws: [{
          textdraw: createTextDraw({ id: "textdraw-1", name: "gLogo", text: "Hello", position: { x: 320, y: 240 } }),
          handle: { text: "gLogo", variable: "gLogo", indexes: [], range: { start: 0, end: 5 } },
          home: { handle: "gLogo", player: null, setter: null, players: [], declaration: null, turn: 0, isCopy: false, array: null },
          declaration: null,
          create: {
            call: EPawnCall.CREATE,
            property: null,
            name: "TextDrawCreate",
            range: { start: 8, end: 45 },
            arguments: [
              { argument: EPawnArgument.X, source: "320.0", range: { start: 23, end: 28 }, isLocked: false },
              { argument: EPawnArgument.Y, source: "240.0", range: { start: 30, end: 35 }, isLocked: false },
              { argument: EPawnArgument.TEXT, source: "\"Hello\"", range: { start: 37, end: 44 }, isLocked: false },
            ],
            isApplied: true,
          },
          calls: [],
          explicit: [],
          verbatim: {},
          named: {},
        }],
        defines: [],
        unattributed: [],
        issues: [],
      });
    });

    it("should read a per-player TextDraw", () => {
      const imported = first("pScore[playerid] = CreatePlayerTextDraw(playerid, 500.0, 20.0, \"Score\");");

      expect(imported.textdraw).toEqual(createTextDraw({ id: "textdraw-1", name: "pScore", scope: EScope.PLAYER, text: "Score", position: { x: 500, y: 20 } }));
      expect(imported.handle).toMatchObject({ text: "pScore[playerid]", variable: "pScore", indexes: ["playerid"] });
    });

    it("should read every TextDraw the code creates, in order, each with an id of its own", () => {
      const { textdraws } = importPawn("a = TextDrawCreate(1.0, 2.0, \"A\");\nb[playerid] = CreatePlayerTextDraw(playerid, 3.0, 4.0, \"B\");\nc = TextDrawCreate(5.0, 6.0, \"C\");");

      expect(textdraws.map(({ textdraw }) => [textdraw.id, textdraw.name, textdraw.scope, textdraw.text])).toEqual([
        ["textdraw-1", "a", EScope.GLOBAL, "A"],
        ["textdraw-2", "b", EScope.PLAYER, "B"],
        ["textdraw-3", "c", EScope.GLOBAL, "C"],
      ]);
    });

    it("should start the ids with what is asked", () => {
      expect(importPawn("a = TextDrawCreate(1.0, 2.0, \"A\");", { idPrefix: "hud:" }).textdraws[0]?.textdraw.id).toBe("hud:1");
      expect(importPawn("a = TextDrawCreate(1.0, 2.0, \"A\");", { idPrefix: "" }).textdraws[0]?.textdraw.id).toBe("1");
      expect(importPawn("a = TextDrawCreate(1.0, 2.0, \"A\");", { idPrefix: undefined }).textdraws[0]?.textdraw.id).toBe("textdraw-1");
    });

    it("should read a create under the name of a wrapper or of the streamer plugin", () => {
      expect(read("td = my_TextDrawCreate(1.0, 2.0, \"A\");").text).toBe("A");
      expect(read("td[playerid] = CreatePlayerTextDrawEx(playerid, 1.0, 2.0, \"A\");").scope).toBe(EScope.PLAYER);
      expect(read("td = CreateDynamicTextDraw(1.0, 2.0, \"A\");").scope).toBe(EScope.GLOBAL);
      expect(read("td[playerid] = CreateDynamicPlayerTextDraw(playerid, 1.0, 2.0, \"A\");").scope).toBe(EScope.PLAYER);
    });

    it("should read the calls whatever the spacing, the lines and the comments", () => {
      const tidy = read("td = TextDrawCreate(320.0, 240.0, \"Hello\");\nTextDrawFont(td, 2);\nTextDrawSetOutline(td, 1);");
      const messy = read("td=TextDrawCreate( 320.0 /* x */,\n\t240.0, // y\n\t\"Hello\"\n) ;TextDrawFont (td,2);TextDrawSetOutline(\n td , 1 )");

      expect(messy).toEqual(tidy);
      expect(messy).toMatchObject({ font: EFont.MENU, outline: 1 });
    });

    it("should pass over what is in a comment or in a string", () => {
      const source = "// a = TextDrawCreate(1.0, 2.0, \"A\");\n/* TextDrawFont(td, 3); */\nprint(\"TextDrawFont(td, 3);\");\ntd = TextDrawCreate(1.0, 2.0, \"A\");";

      expect(importPawn(source).textdraws).toHaveLength(1);
      expect(read(source).font).toBe(DEFAULT_TEXTDRAW.font);
    });

    it("should pass over the declaration and the definition of a wrapper, and over a #define", () => {
      const source = "native Text:TextDrawCreate(Float:x, Float:y, text[]);\n#define TextDrawColour TextDrawColor\nstock SetFont(Text:td) { TextDrawFont(td, 3); }\ntd = TextDrawCreate(1.0, 2.0, \"A\");";
      const { textdraws, unattributed } = importPawn(source);

      expect(textdraws).toHaveLength(1);
      expect(unattributed).toEqual([]);
      expect(textdraws[0]?.calls.map(call => call.name)).toEqual(["TextDrawFont"]);
    });
  });

  describe("setters", () => {
    it("should read every setter of a global TextDraw, in either spelling", () => {
      const lines = [
        "td = TextDrawCreate(10.0, 20.0, \"Text\");",
        "TextDrawLetterSize(td, 0.3, 1.2);",
        "TextDrawTextSize(td, 200.0, 20.0);",
        "TextDrawAlignment(td, 2);",
        "TextDrawColor(td, 0xFF0000FF);",
        "TextDrawUseBox(td, 1);",
        "TextDrawBoxColour(td, 0x00000080);",
        "TextDrawSetShadow(td, 0);",
        "TextDrawSetOutline(td, 1);",
        "TextDrawBackgroundColor(td, 255);",
        "TextDrawFont(td, 3);",
        "TextDrawSetProportional(td, 0);",
        "TextDrawSetSelectable(td, true);",
        "TextDrawSetPreviewModel(td, 411);",
        "TextDrawSetPreviewRot(td, -16.0, 0.0, -55.0, 1.5);",
        "TextDrawSetPreviewVehicleColours(td, 3, 6);",
      ];
      const imported = first(lines.join("\n"));

      expect(imported.textdraw).toEqual(createTextDraw({
        id: "textdraw-1",
        name: "td",
        text: "Text",
        position: { x: 10, y: 20 },
        letterSize: { x: Math.fround(0.3), y: Math.fround(1.2) },
        textSize: { x: 200, y: 20 },
        alignment: EAlignment.CENTER,
        color: 0xFF0000FF,
        useBox: true,
        boxColor: 0x00000080,
        shadow: 0,
        outline: 1,
        backgroundColor: 0x000000FF,
        font: EFont.PRICEDOWN,
        proportional: false,
        selectable: true,
        preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 1.5, vehicleColors: [3, 6] },
      }));
      expect(imported.explicit).toEqual(Object.values(EPawnProperty));
      expect(imported.calls.every(call => call.isApplied && call.call === EPawnCall.SETTER)).toBe(true);
    });

    it("should read every setter of a per-player TextDraw, in either spelling and under the streamer plugin's names", () => {
      const lines = [
        "hud[playerid][3] = CreatePlayerTextDraw(playerid, 10.0, 20.0, \"Text\");",
        "PlayerTextDrawLetterSize(playerid, hud[playerid][3], 0.5, 2.0);",
        "PlayerTextDrawColour(playerid, hud[playerid][3], -1);",
        "PlayerTextDrawBoxColor(playerid, hud[playerid][3], 150);",
        "PlayerTextDrawBackgroundColour(playerid, hud[playerid][3], 0);",
        "PlayerTextDrawSetPreviewVehCol(playerid, hud[playerid][3], 1, 2);",
        "DynPlayerTextSetProportional(playerid, hud[playerid][3], false, __FILE__, __LINE__);",
        "DynamicPlayerTextDrawSetPrevMdl(playerid, hud[playerid][3], 19300, \"hud.pwn\", 12);",
      ];

      expect(read(lines.join("\n"))).toEqual(createTextDraw({
        id: "textdraw-1",
        name: "hud_3",
        scope: EScope.PLAYER,
        text: "Text",
        position: { x: 10, y: 20 },
        letterSize: { x: 0.5, y: 2 },
        color: 0xFFFFFFFF,
        boxColor: 150,
        backgroundColor: 0,
        proportional: false,
        preview: { model: 19300, vehicleColors: [1, 2] },
      }));
      expect(codes(lines.join("\n"))).toEqual([]);
    });

    it("should tell which properties are set, in the order they are, and leave the others at the defaults", () => {
      const imported = first("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawFont(td, 1);\nTextDrawSetShadow(td, 2);\nTextDrawColor(td, 5);");

      expect(imported.explicit).toEqual([EPawnProperty.FONT, EPawnProperty.SHADOW, EPawnProperty.COLOR]);
      expect(imported.textdraw).toEqual(createTextDraw({ id: "textdraw-1", name: "td", text: "A", position: { x: 1, y: 2 }, color: 5 }));
    });

    it("should tell where each call and each argument stands", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\n  TextDrawLetterSize( td , 0.3 ,1.2 ) ;";
      const [call] = first(source).calls;

      expect(source.slice(call?.range.start, call?.range.end)).toBe("TextDrawLetterSize( td , 0.3 ,1.2 )");
      expect(call?.arguments.map(argument => [argument.argument, argument.source, source.slice(argument.range.start, argument.range.end)])).toEqual([
        [EPawnArgument.LETTER_WIDTH, "0.3", "0.3"],
        [EPawnArgument.LETTER_HEIGHT, "1.2", "1.2"],
      ]);
      expect(call).toMatchObject({ call: EPawnCall.SETTER, property: EPawnProperty.LETTER_SIZE, name: "TextDrawLetterSize", isApplied: true });
    });

    it("should keep the calls that show, hide and destroy with the TextDraw, without taking anything from them", () => {
      const imported = first("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawShowForPlayer(playerid, td);\nTextDrawShowForAll(td);\nTextDrawHideForPlayer(playerid, td);\nTextDrawHideForAll(td);\nTextDrawDestroy(td);");

      expect(imported.calls.map(call => [call.call, call.isApplied, call.arguments])).toEqual([
        [EPawnCall.SHOW, false, []],
        [EPawnCall.SHOW, false, []],
        [EPawnCall.HIDE, false, []],
        [EPawnCall.HIDE, false, []],
        [EPawnCall.DESTROY, false, []],
      ]);
      expect(imported.explicit).toEqual([]);
    });
  });

  describe("values", () => {
    it("should read numbers in every form", () => {
      expect(read("td = TextDrawCreate(1_000.0, -5.5, \"A\");").position).toEqual({ x: 1000, y: -5.5 });
      expect(read("td = TextDrawCreate((320.0), 1.0e2, \"A\");").position).toEqual({ x: 320, y: 100 });
      expect(read("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetShadow(td, 0b101);\nTextDrawSetOutline(td, -1);").shadow).toBe(5);
      expect(read("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetOutline(td, -1);").outline).toBe(-1);
      expect(read("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetOutline(td, (2));").outline).toBe(2);
    });

    it("should hold a float as the float32 the script holds", () => {
      const textdraw = read("td = TextDrawCreate(317.8, 0.479999, \"A\");");

      expect(textdraw.position).toEqual({ x: Math.fround(317.8), y: Math.fround(0.479999) });
    });

    it("should hold a float as the model holds the same number, whether the code writes it or leaves it out", () => {
      const bare = read("td = TextDrawCreate(0.0, 0.0, \"_\");");
      const written = read("td = TextDrawCreate(0.0, 0.0, \"_\");\nTextDrawLetterSize(td, 0.48, 1.12);\nTextDrawTextSize(td, 1280.0, 1280.0);");
      const created = createTextDraw({ id: "textdraw-1", name: "td", position: { x: 317.8, y: 0.1 }, letterSize: { x: 0.3, y: 1.2 }, preview: { rotation: { x: 0.1, y: -22.3, z: 359.9 }, zoom: 0.7 } });

      expect(bare).toEqual(createTextDraw({ id: "textdraw-1", name: "td" }));
      expect(written).toEqual(bare);
      expect(read("td = TextDrawCreate(317.8, 0.1, \"_\");\nTextDrawLetterSize(td, 0.3, 1.2);\nTextDrawSetPreviewRot(td, 0.1, -22.3, 359.9, 0.7);")).toEqual(created);
    });

    it("should hold a zero written with a sign as the zero the model holds, which has none, in every float", () => {
      const textdraw = read("td = TextDrawCreate(-0.0, -0.0, \"_\");\nTextDrawLetterSize(td, -0.0, -0.0);\nTextDrawTextSize(td, -0.0, -0.0);\nTextDrawSetPreviewRot(td, -0.0, -0.0, -0.0, -0.0);");
      const { letterSize, position, preview, textSize } = textdraw;
      const floats = [position.x, position.y, letterSize.x, letterSize.y, textSize.x, textSize.y, preview.rotation.x, preview.rotation.y, preview.rotation.z, preview.zoom];

      expect(floats).toHaveLength(10);
      expect(floats.filter(value => !Object.is(value, 0))).toEqual([]);
    });

    it("should read a color in hexadecimal of either case, in decimal and with a sign, as a number that is never negative", () => {
      const color = (written: string): number => read(`td = TextDrawCreate(1.0, 2.0, "A");\nTextDrawColor(td, ${written});`).color;

      expect(color("0xFF0000FF")).toBe(0xFF0000FF);
      expect(color("0xff0000ff")).toBe(0xFF0000FF);
      expect(color("-16776961")).toBe(0xFF0000FF);
      expect(color("-1")).toBe(0xFFFFFFFF);
      expect(color("255")).toBe(0x000000FF);
      expect(color("4278190335")).toBe(0xFF0000FF);
      expect(color("0")).toBe(0);
    });

    it("should read a switch from 1 and 0, from true and false, and from any other number as on", () => {
      const box = (written: string): boolean => read(`td = TextDrawCreate(1.0, 2.0, "A");\nTextDrawUseBox(td, ${written});`).useBox;

      expect(box("1")).toBe(true);
      expect(box("true")).toBe(true);
      expect(box("bool:1")).toBe(true);
      expect(box("2")).toBe(true);
      expect(box("0")).toBe(false);
      expect(box("false")).toBe(false);
      expect(read("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetProportional(td, false);").proportional).toBe(false);
      expect(read("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetSelectable(td, true);").selectable).toBe(true);
    });

    it("should read a font and an alignment from a number or from any of their names", () => {
      const font = (written: string): number => read(`td = TextDrawCreate(1.0, 2.0, "A");\nTextDrawFont(td, ${written});`).font;
      const alignment = (written: string): number => read(`td = TextDrawCreate(1.0, 2.0, "A");\nTextDrawAlignment(td, ${written});`).alignment;

      expect(font("0")).toBe(EFont.GOTHIC);
      expect(font("TEXT_DRAW_FONT_2")).toBe(EFont.MENU);
      expect(font("TEXT_DRAW_FONT_BANK")).toBe(EFont.GOTHIC);
      expect(font("TEXT_DRAW_FONT_BANK_GOTHIC")).toBe(EFont.MENU);
      expect(font("TEXT_DRAW_FONT_SPRITE_DRAW")).toBe(EFont.SPRITE);
      expect(font("TEXT_DRAW_FONT:5")).toBe(EFont.PREVIEW);
      expect(font("_:TEXT_DRAW_FONT_3")).toBe(EFont.PRICEDOWN);
      expect(alignment("3")).toBe(EAlignment.RIGHT);
      expect(alignment("TEXT_DRAW_ALIGN_CENTRE")).toBe(EAlignment.CENTER);
      expect(alignment("TEXT_DRAW_ALIGN_CENTER")).toBe(EAlignment.CENTER);
      expect(alignment("TEXT_DRAW_ALIGN_LEFT")).toBe(EAlignment.LEFT);
    });

    it("should read the constants the code defines, and arithmetic on them", () => {
      const source = [
        "#define HUD_X 320.0",
        "#define HUD_W (100.0)",
        "const HUD_FONT = 2;",
        "static const Float:HUD_Y = 20.0;",
        "enum { E_SHADOW_NONE, E_SHADOW_SOFT }",
        "td = TextDrawCreate(HUD_X + 12.0, HUD_Y, \"A\");",
        "TextDrawTextSize(td, (HUD_W / 2.0), float(3));",
        "TextDrawFont(td, HUD_FONT);",
        "TextDrawSetShadow(td, E_SHADOW_SOFT);",
      ].join("\n");
      const imported = first(source);

      expect(imported.textdraw).toMatchObject({ position: { x: 332, y: 20 }, textSize: { x: 50, y: 3 }, font: EFont.MENU, shadow: 1 });
      expect(imported.verbatim).toEqual({});
      expect(codes(source)).toEqual([]);
    });

    it("should read a value behind a tag that the code defines away for a server without it", () => {
      const source = "#if !defined TEXT_DRAW_FONT\n\t#define TEXT_DRAW_FONT: _:\n\t#define TEXT_DRAW_ALIGN: _:\n#endif\ntd = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawFont(td, TEXT_DRAW_FONT:3);\nTextDrawAlignment(td, TEXT_DRAW_ALIGN:2);";

      expect(read(source)).toMatchObject({ font: EFont.PRICEDOWN, alignment: EAlignment.CENTER });
      expect(codes(source)).toEqual([]);
    });

    it("should read a #define as the text it stands for, which is not always the value it has alone", () => {
      const source = "#define HUD_W 100.0 + 20.0\n#define HUD_ROWS 1 + 1\ntd = TextDrawCreate(HUD_W, HUD_W / 2.0, \"A\");\nTextDrawSetShadow(td, HUD_ROWS * 2);";

      expect(read(source)).toMatchObject({ position: { x: 120, y: 110 }, shadow: 3 });
      expect(codes(source)).toEqual([]);
    });

    it("should keep every argument as written beside the value it comes to", () => {
      const imported = first("#define HUD_X 320.0\ntd = TextDrawCreate(HUD_X + 12.0, 0.479999, \"A\");\nTextDrawAlignment(td, TEXT_DRAW_ALIGN_CENTRE);\nTextDrawColor(td, 0xff0000ff);");

      expect(imported.create.arguments.map(argument => argument.source)).toEqual(["HUD_X + 12.0", "0.479999", "\"A\""]);
      expect(imported.calls.flatMap(call => call.arguments).map(argument => argument.source)).toEqual(["TEXT_DRAW_ALIGN_CENTRE", "0xff0000ff"]);
    });
  });

  describe("texts", () => {
    it("should read a string with its escapes, in its packed and raw forms", () => {
      expect(read("td = TextDrawCreate(1.0, 2.0, \"say \\\"hi\\\" \\\\ 50%\");").text).toBe("say \"hi\" \\ 50%");
      expect(read("td = TextDrawCreate(1.0, 2.0, !\"packed\");").text).toBe("packed");
      expect(read("td = TextDrawCreate(1.0, 2.0, \\\"a\\b\");").text).toBe("a\\b");
    });

    it("should read the game's bytes above 127 as the accented letters the game draws", () => {
      expect(read("td = TextDrawCreate(1.0, 2.0, \"Cami\\xA6;n \\174;\");").text).toBe("Camión ñ");
      expect(read("td = TextDrawCreate(1.0, 2.0, \"Cami¦n ® ž\");").text).toBe("Camión ñ é");
    });

    it("should join strings side by side, and a constant between them", () => {
      expect(read("td = TextDrawCreate(1.0, 2.0, \"Hello \" \"world\");").text).toBe("Hello world");
      expect(read("#define MAX_SLOTS 10\ntd = TextDrawCreate(1.0, 2.0, \"Slot 1/\" #MAX_SLOTS);").text).toBe("Slot 1/10");
      expect(read("#define TITLE \"Bank\"\ntd = TextDrawCreate(1.0, 2.0, TITLE);").text).toBe("Bank");
    });

    it("should read a string that goes on over a joined line", () => {
      expect(read("td = TextDrawCreate(1.0, 2.0, \"Hello \\\n      world\");").text).toBe("Hello world");
    });

    it("should read a sprite's texture and a text with tokens as they are", () => {
      expect(read("td = TextDrawCreate(1.0, 2.0, \"hud:radar_impound\");").text).toBe("hud:radar_impound");
      expect(read("td = TextDrawCreate(1.0, 2.0, \"~r~HP: ~w~100~n~_\");").text).toBe("~r~HP: ~w~100~n~_");
    });

    it("should keep a byte the game has no character for as the character the fonts have stand in for it, and tell of it", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"a\\xC8;b\\tc\\xC8;\");";
      const imported = first(source);

      expect(imported.textdraw.text).toBe("a\uE0C8b\tc\uE0C8");
      expect(encodeText(imported.textdraw.text)).toEqual({ bytes: [97, 200, 98, 9, 99, 200], unencodable: [] });
      expect(imported.create.arguments[2]).toMatchObject({ isLocked: false, source: "\"a\\xC8;b\\tc\\xC8;\"" });
      expect(imported.verbatim).toEqual({});
      expect(importPawn(source).issues).toEqual([{
        code: EPawnIssueCode.UNKNOWN_BYTE,
        severity: ESeverity.WARNING,
        textdrawId: "textdraw-1",
        range: { start: 30, end: 47 },
        isGuess: true,
        message: "The text holds bytes the game's set has no character for: 200, 9. Each is kept, as the character that stands in for it.",
      }]);
      expect(importPawn("td = TextDrawCreate(1.0, 2.0, \"\\xC8;\");").issues[0]?.message).toBe("The text holds a byte the game's set has no character for: 200. It is kept, as the character that stands in for it.");
    });

    it("should tell of every byte from 1 to 255 that stands for no character, and of no other", () => {
      const unknown = Array.from({ length: 255 }, (_, index) => index + 1).filter((byte) => {
        const escape = `\\x${byte.toString(16).padStart(2, "0")};`;

        return importPawn(`td = TextDrawCreate(1.0, 2.0, "${escape}");`).issues.some(issue => issue.code === EPawnIssueCode.UNKNOWN_BYTE);
      });

      expect(unknown).toEqual([...Array.from({ length: 31 }, (_, index) => index + 1), 127, ...Array.from({ length: 80 }, (_, index) => index + 176)]);
    });

    it("should read every byte from 1 to 255 as the character the fonts read it as, which they write back as the same byte", () => {
      for (let byte = 1; byte <= 255; byte++) {
        const { text } = read(`td = TextDrawCreate(1.0, 2.0, "\\x${byte.toString(16).padStart(2, "0")};");`);

        expect(text).toBe(decodeText([byte]));
        expect(encodeText(text).bytes).toEqual([byte]);
      }
    });

    it("should read the byte of the caret as a caret, though the game draws an inverted exclamation mark from it", () => {
      expect(read("td = TextDrawCreate(1.0, 2.0, \"^Hola!\");").text).toBe("^Hola!");
      expect(importPawn("td = TextDrawCreate(1.0, 2.0, \"^Hola!\");").issues).toEqual([]);
    });

    it("should take the text of a set-string in the function that creates, before the TextDraw is shown", () => {
      const imported = first("td = TextDrawCreate(1.0, 2.0, \"_\");\nTextDrawSetString(td, \"Hello\");\nTextDrawShowForAll(td);\nTextDrawSetString(td, \"Later\");");

      expect(imported.textdraw.text).toBe("Hello");
      expect(imported.calls.map(call => [call.call, call.isApplied])).toEqual([[EPawnCall.STRING, true], [EPawnCall.SHOW, false], [EPawnCall.STRING, false]]);
    });
  });

  describe("what is computed", () => {
    it("should lock an argument whose value is not in the code, keep it as written and tell of it", () => {
      const source = "td = TextDrawCreate(baseX, floatadd(y, 2.0), GetTitle(playerid));";
      const imported = first(source);

      expect(imported.textdraw).toEqual(createTextDraw({ id: "textdraw-1", name: "td" }));
      expect(imported.create.arguments.map(argument => [argument.source, argument.isLocked])).toEqual([["baseX", true], ["floatadd(y, 2.0)", true], ["GetTitle(playerid)", true]]);
      expect(imported.verbatim).toEqual({ [EPawnArgument.X]: "baseX", [EPawnArgument.Y]: "floatadd(y, 2.0)", [EPawnArgument.TEXT]: "GetTitle(playerid)" });
      expect(importPawn(source).issues).toEqual([
        { code: EPawnIssueCode.COMPUTED_ARGUMENT, severity: ESeverity.WARNING, textdrawId: "textdraw-1", range: { start: 20, end: 25 }, isGuess: false, message: "The value of position x is not in the code: it is given as baseX. It is kept as written." },
        { code: EPawnIssueCode.COMPUTED_ARGUMENT, severity: ESeverity.WARNING, textdrawId: "textdraw-1", range: { start: 27, end: 43 }, isGuess: false, message: "The value of position y is not in the code: it is given as floatadd(y, 2.0). It is kept as written." },
        { code: EPawnIssueCode.COMPUTED_ARGUMENT, severity: ESeverity.WARNING, textdrawId: "textdraw-1", range: { start: 45, end: 63 }, isGuess: false, message: "The value of text is not in the code: it is given as GetTitle(playerid). It is kept as written." },
      ]);
    });

    it("should lock an argument given by a name that the code gives two meanings", () => {
      const source = "#if defined WIDE\n#define HUD_X 500.0\n#else\n#define HUD_X 400.0\n#endif\ntd = TextDrawCreate(HUD_X, 2.0, \"A\");";

      expect(read(source).position).toEqual({ x: DEFAULT_TEXTDRAW.position.x, y: 2 });
      expect(first(source).verbatim).toEqual({ [EPawnArgument.X]: "HUD_X" });
      expect(codes(source)).toEqual([EPawnIssueCode.COMPUTED_ARGUMENT]);
    });

    it("should lock one argument of a call and read the other", () => {
      const imported = first("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawLetterSize(td, 0.3, scale * 1.2);");

      expect(imported.textdraw.letterSize).toEqual({ x: Math.fround(0.3), y: DEFAULT_TEXTDRAW.letterSize.y });
      expect(imported.verbatim).toEqual({ [EPawnArgument.LETTER_HEIGHT]: "scale * 1.2" });
      expect(imported.explicit).toEqual([EPawnProperty.LETTER_SIZE]);
    });

    it("should lock arithmetic that holds a variable, a macro that takes arguments, and a condition", () => {
      const source = "#define COLOR_WITH_ALPHA(%0,%1) ((%0) << 8 | (%1))\ntd = TextDrawCreate(uiX[playerid] - (uiWidth[playerid] * 0.666666667), 2.0, \"A\");\nTextDrawColor(td, COLOR_WITH_ALPHA(0xFF0000, alpha));\nTextDrawFont(td, big ? 3 : 1);";

      expect(first(source).verbatim).toEqual({
        [EPawnArgument.X]: "uiX[playerid] - (uiWidth[playerid] * 0.666666667)",
        [EPawnArgument.COLOR]: "COLOR_WITH_ALPHA(0xFF0000, alpha)",
        [EPawnArgument.FONT]: "big ? 3 : 1",
      });
      expect(codes(source)).toEqual([EPawnIssueCode.COMPUTED_ARGUMENT, EPawnIssueCode.COMPUTED_ARGUMENT, EPawnIssueCode.COMPUTED_ARGUMENT]);
    });

    it("should lock a number where a text is taken, and a text where a number is", () => {
      expect(first("td = TextDrawCreate(1.0, 2.0, 5);").verbatim).toEqual({ [EPawnArgument.TEXT]: "5" });
      expect(first("td = TextDrawCreate(\"a\", 2.0, \"A\");").verbatim).toEqual({ [EPawnArgument.X]: "\"a\"" });
    });

    it("should lock a text that is followed by format arguments, show it as written and keep its arguments with it", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"Score: %d of %d\", score, total);";
      const imported = first(source);

      expect(imported.textdraw.text).toBe("Score: %d of %d");
      expect(imported.create.arguments[2]).toEqual({ argument: EPawnArgument.TEXT, source: "\"Score: %d of %d\", score, total", range: { start: 30, end: 61 }, isLocked: true });
      expect(imported.verbatim).toEqual({ [EPawnArgument.TEXT]: "\"Score: %d of %d\", score, total" });
      expect(importPawn(source).issues.map(issue => [issue.code, issue.message])).toEqual([
        [EPawnIssueCode.COMPUTED_ARGUMENT, "The text is followed by format arguments, which the server fills in while it runs: \"Score: %d of %d\", score, total. It is kept as written."],
      ]);
    });

    it("should lock a text that is a variable with format arguments after it, and show nothing of it", () => {
      const imported = first("td[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, fmt, score);");

      expect(imported.textdraw.text).toBe(DEFAULT_TEXTDRAW.text);
      expect(imported.verbatim).toEqual({ [EPawnArgument.TEXT]: "fmt, score" });
    });

    it("should tell nothing of the computed arguments of a call that gives the TextDraw nothing", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawShowForAll(td);\nTextDrawSetString(td, str);\nTextDrawColor(td, color);\nTextDrawColor(td, other);";
      const imported = first(source);

      expect(codes(source)).toEqual([EPawnIssueCode.COMPUTED_ARGUMENT]);
      expect(imported.calls.map(call => [call.isApplied, call.arguments.map(argument => argument.isLocked)])).toEqual([[false, []], [false, [true]], [true, [true]], [false, [true]]]);
      expect(imported.verbatim).toEqual({ [EPawnArgument.COLOR]: "color" });
    });
  });

  describe("what the compiler passes as it is", () => {
    it("should read a whole number where a float is taken as the float the compiler makes of it, with nothing to tell", () => {
      const source = "#define HUD_X 320\nenum { HUD_Y = 100 }\ntd = TextDrawCreate(HUD_X, HUD_Y, \"A\");\nTextDrawLetterSize(td, _:1, 'A');\nTextDrawSetPreviewRot(td, -6, 5, 25, 1.0);";

      expect(read(source)).toMatchObject({ position: { x: 320, y: 100 }, letterSize: { x: 1, y: 65 }, preview: { rotation: { x: -6, y: 5, z: 25 }, zoom: 1 } });
      expect(first(source).verbatim).toEqual({});
      expect(codes(source)).toEqual([]);
      expect(read("td = TextDrawCreate(16777217, 0x7FFFFFFF, \"A\");").position).toEqual({ x: 16777216, y: 2147483648 });
    });

    it("should read a whole number with a tag of its own where a float is taken as the float its bits make, and tell of it", () => {
      const source = "td = TextDrawCreate(bool:1, 240.0, \"A\");";

      expect(read(source).position).toEqual({ x: cellToFloat(1), y: 240 });
      expect(importPawn(source).issues).toEqual([{
        code: EPawnIssueCode.TAG_MISMATCH,
        severity: ESeverity.WARNING,
        textdrawId: "textdraw-1",
        range: { start: 20, end: 26 },
        isGuess: true,
        message: `The value of position x is a whole number with a tag of its own where a float is taken: bool:1. The compiler passes its bits unchanged, which make ${cellToFloat(1)}.`,
      }]);
      expect(read("enum E_HUD { HUD_X = 320 }\ntd = TextDrawCreate(HUD_X, true, \"A\");").position).toEqual({ x: cellToFloat(320), y: cellToFloat(1) });
    });

    it("should read a float where a whole number is taken as the whole number its bits make, and tell of it", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetShadow(td, 1.0);\nTextDrawColor(td, 1.0);\nTextDrawUseBox(td, 0.0);";

      expect(read(source)).toMatchObject({ shadow: floatToCell(1), color: floatToCell(1), useBox: false });
      expect(importPawn(source).issues.map(issue => [issue.code, issue.message])).toEqual([
        [EPawnIssueCode.TAG_MISMATCH, "The value of shadow is a float where a whole number is taken: 1.0. The compiler passes its bits unchanged, which make 1065353216."],
        [EPawnIssueCode.TAG_MISMATCH, "The value of color is a float where a whole number is taken: 1.0. The compiler passes its bits unchanged, which make 1065353216."],
        [EPawnIssueCode.TAG_MISMATCH, "The value of use box is a float where a whole number is taken: 0.0. The compiler passes its bits unchanged, which make 0."],
      ]);
    });

    it("should read a tag as changing no bit", () => {
      expect(read("td = TextDrawCreate(Float:320, 2.0, \"A\");").position.x).toBe(cellToFloat(320));
      expect(codes("td = TextDrawCreate(Float:320, 2.0, \"A\");")).toEqual([]);
      expect(codes("td = TextDrawCreate(float(320), 2.0, \"A\");")).toEqual([]);
    });

    it("should tell of a float written with an exponent that builds of the compiler do not raise alike", () => {
      expect(pointed("td = TextDrawCreate(1.0e-3, 1.5e5, \"A\");\nTextDrawTextSize(td, 1.0e2, 1.0e12);\nTextDrawColor(td, 0xe5e5e5ff);")).toEqual([
        [EPawnIssueCode.UNRELIABLE_EXPONENT, "1.0e-3"],
        [EPawnIssueCode.UNRELIABLE_EXPONENT, "1.5e5"],
        [EPawnIssueCode.UNRELIABLE_EXPONENT, "1.0e12"],
      ]);
      expect(read("td = TextDrawCreate(1.0e-3, 1.5e5, \"A\");").position).toEqual({ x: Math.fround(0.001), y: 150000 });
    });

    it("should tell of an exponent by the number it is, however many zeros it is written with", () => {
      expect(codes("td = TextDrawCreate(1.0e0, 2.5e4, \"A\");\nTextDrawTextSize(td, 1.0e04, 1.0e000);\nTextDrawLetterSize(td, 1.0e-0, 1.0e-00);")).toEqual([]);
      expect(pointed("td = TextDrawCreate(1.0e05, 1.0e010, \"A\");\nTextDrawTextSize(td, 1.0e-01, 1.0e30);")).toEqual([
        [EPawnIssueCode.UNRELIABLE_EXPONENT, "1.0e05"],
        [EPawnIssueCode.UNRELIABLE_EXPONENT, "1.0e010"],
        [EPawnIssueCode.UNRELIABLE_EXPONENT, "1.0e-01"],
        [EPawnIssueCode.UNRELIABLE_EXPONENT, "1.0e30"],
      ]);
      expect(read("td = TextDrawCreate(1.0e04, 1.0e-0, \"A\");").position).toEqual({ x: 10000, y: 1 });
    });
  });

  describe("what the model cannot hold", () => {
    it("should read alignment 0 as left, which is how the game draws it, and tell of it", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawAlignment(td, 0);";
      const imported = first(source);

      expect(imported.textdraw.alignment).toBe(EAlignment.LEFT);
      expect(imported.explicit).toEqual([EPawnProperty.ALIGNMENT]);
      expect(imported.verbatim).toEqual({});
      expect(importPawn(source).issues).toEqual([{
        code: EPawnIssueCode.ALIGNMENT_NOT_SET,
        severity: ESeverity.WARNING,
        textdrawId: "textdraw-1",
        range: { start: 58, end: 59 },
        isGuess: true,
        message: "The alignment is 0, which is what a TextDraw has before any is set. The game draws it as left, and so it is read.",
      }]);
    });

    it("should lock an alignment that is none of 0 to 3, leave the TextDraw its default and tell of it", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawAlignment(td, 2);\nTextDrawAlignment(td, 7);";
      const imported = first(source);

      expect(imported.textdraw.alignment).toBe(DEFAULT_TEXTDRAW.alignment);
      expect(imported.calls.map(call => call.isApplied)).toEqual([false, true]);
      expect(imported.verbatim).toEqual({ [EPawnArgument.ALIGNMENT]: "7" });
      expect(importPawn(source).issues.map(issue => [issue.code, issue.severity, issue.message])).toEqual([
        [EPawnIssueCode.UNSUPPORTED_ALIGNMENT, ESeverity.ERROR, "The alignment is 7, and the game has the alignments 1, 2 and 3. It is kept as written."],
      ]);
      expect(codes("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawAlignment(td, UNKNOWN_TEXT_DRAW_ALIGN);")).toEqual([EPawnIssueCode.UNSUPPORTED_ALIGNMENT]);
    });

    it("should lock a font that is none of 0 to 5, leave the TextDraw its default and tell of it", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawFont(td, 6);";
      const imported = first(source);

      expect(imported.textdraw.font).toBe(DEFAULT_TEXTDRAW.font);
      expect(imported.verbatim).toEqual({ [EPawnArgument.FONT]: "6" });
      expect(imported.explicit).toEqual([EPawnProperty.FONT]);
      expect(importPawn(source).issues.map(issue => [issue.code, issue.severity, issue.message])).toEqual([
        [EPawnIssueCode.UNSUPPORTED_FONT, ESeverity.ERROR, "The font is 6, and the game has the fonts 0 to 5. It is kept as written."],
      ]);
      expect(codes("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawFont(td, -1);")).toEqual([EPawnIssueCode.UNSUPPORTED_FONT]);
    });

    it("should lock a float whose bits make no number or an infinite one, leave the TextDraw its default and tell of it", () => {
      const source = "td = TextDrawCreate(Float:-1, Float:0x7F800000, \"A\");\nTextDrawSetPreviewRot(td, Float:-6, 5, 25, 1.0);";
      const imported = first(source);

      expect(imported.textdraw.position).toEqual(DEFAULT_TEXTDRAW.position);
      expect(imported.textdraw.preview.rotation).toEqual({ x: 0, y: 5, z: 25 });
      expect(imported.verbatim).toEqual({ [EPawnArgument.X]: "Float:-1", [EPawnArgument.Y]: "Float:0x7F800000", [EPawnArgument.PREVIEW_ROTATION_X]: "Float:-6" });
      expect(imported.create.arguments.map(argument => argument.isLocked)).toEqual([true, true, false]);
      expect(importPawn(source).issues).toEqual([
        {
          code: EPawnIssueCode.NOT_FINITE,
          severity: ESeverity.ERROR,
          textdrawId: "textdraw-1",
          range: { start: 20, end: 28 },
          isGuess: false,
          message: "The value of position x is given as Float:-1, whose bits make no number. No TextDraw holds that, so it is kept as written.",
        },
        {
          code: EPawnIssueCode.NOT_FINITE,
          severity: ESeverity.ERROR,
          textdrawId: "textdraw-1",
          range: { start: 30, end: 46 },
          isGuess: false,
          message: "The value of position y is given as Float:0x7F800000, whose bits make an infinite number. No TextDraw holds that, so it is kept as written.",
        },
        {
          code: EPawnIssueCode.NOT_FINITE,
          severity: ESeverity.ERROR,
          textdrawId: "textdraw-1",
          range: { start: 80, end: 88 },
          isGuess: false,
          message: "The value of rotation x is given as Float:-6, whose bits make no number. No TextDraw holds that, so it is kept as written.",
        },
      ]);
    });

    it("should tell nothing of such a float when another setter takes the place of its own", () => {
      expect(codes("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawLetterSize(td, Float:-1, Float:-1);\nTextDrawLetterSize(td, 0.3, 1.2);")).toEqual([]);
    });

    it("should give every TextDraw floats a document can hold, whatever a script passes for them", () => {
      for (const cell of ["-1", "0x7FFFFFFF", "Float:-1", "Float:-8388608", "Float:-8388607", "Float:0x7F7FFFFF", "Float:0x7F800000", "Float:0x80000000", "-Float:0xFFFFFFFF", "bool:-1", "99999999999999999999999999999999999999999.0", "cellmin"]) {
        const textdraw = read(`td = TextDrawCreate(${cell}, ${cell}, "A");\nTextDrawLetterSize(td, ${cell}, ${cell});\nTextDrawTextSize(td, ${cell}, ${cell});\nTextDrawSetPreviewRot(td, ${cell}, ${cell}, ${cell}, ${cell});`);
        const numbers = Object.values(EPawnArgument).map(argument => getArgumentValue(textdraw, argument)).filter(value => typeof value === "number");

        expect(numbers.filter(value => !Number.isFinite(value)), cell).toEqual([]);
      }
    });

    it("should write such a float back as it was, with the rest of its setter", () => {
      const { textdraw, explicit, verbatim } = first("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetPreviewRot(td, Float:-6, 0.0, 25.0, 1.0);");
      const { code, issues } = exportPawn([textdraw], { explicit: { [textdraw.id]: explicit }, verbatim: { [textdraw.id]: verbatim } });

      expect(code).toContain("TextDrawSetPreviewRot(td, Float:-6, 0.0, 25.0, 1.0);");
      expect(issues).toEqual([]);
    });

    it("should name a TextDraw after its handle, as a valid symbol of its own", () => {
      const source = [
        "Textdraw0 = TextDrawCreate(1.0, 2.0, \"A\");",
        "hud[playerid][3] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");",
        "g_Hud[ playerid ][E_HUD_CLOCK] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"C\");",
        "td[i + 1] = TextDrawCreate(1.0, 2.0, \"D\");",
        "Textdraw0 = TextDrawCreate(1.0, 2.0, \"E\");",
        "slot[i][2] = CreatePlayerTextDraw(i, 1.0, 2.0, \"F\");",
        "aVeryLongVariableNameThatGoesOnAndOn = TextDrawCreate(1.0, 2.0, \"G\");",
        "grid[][] = TextDrawCreate(1.0, 2.0, \"H\");",
      ].join("\n");

      expect(importPawn(source).textdraws.map(({ textdraw }) => textdraw.name)).toEqual([
        "Textdraw0",
        "hud_3",
        "g_Hud_E_HUD_CLOCK",
        "td_i___1",
        "Textdraw0_2",
        "slot_2",
        "aVeryLongVariableNameThatGoesOn",
        "grid__",
      ]);
    });
  });

  describe("arguments passed another way", () => {
    it("should give the zoom of a model preview the 1.0 the includes declare when a call leaves it out", () => {
      const imported = first("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetPreviewRot(td, 0.0, 0.0, 30.0, 2.0);\nTextDrawSetPreviewRot(td, 10.0, 0.0, 30.0);");

      expect(imported.textdraw.preview).toMatchObject({ rotation: { x: 10, y: 0, z: 30 }, zoom: 1 });
      expect(imported.calls[1]?.arguments).toHaveLength(3);
      expect(codes("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetPreviewRot(td, 10.0, 0.0, 30.0);")).toEqual([]);
    });

    it("should take an underscore in the place of an argument for the value the includes declare", () => {
      expect(read("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetPreviewRot(td, 10.0, 0.0, 30.0, _);").preview.zoom).toBe(1);
    });

    it("should read an argument passed by the name either include gives its parameter", () => {
      const source = "td[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");\nPlayerTextDrawSetPreviewRot(playerid, td[playerid], 1.0, 2.0, 3.0, .zoom = 2.0);\nPlayerTextDrawLetterSize(playerid, td[playerid], .height = 2.0, .x = 0.5);\nPlayerTextDrawUseBox(playerid, td[playerid], .boxEnabled = true);";
      const imported = first(source);

      expect(imported.textdraw).toMatchObject({ letterSize: { x: 0.5, y: 2 }, useBox: true, preview: { rotation: { x: 1, y: 2, z: 3 }, zoom: 2 } });
      expect(imported.calls[0]?.arguments.at(-1)).toMatchObject({ argument: EPawnArgument.PREVIEW_ZOOM, source: "2.0" });
      expect(codes(source)).toEqual([]);
    });

    it("should tell of an argument passed under a name the function does not have", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetPreviewRot(td, 1.0, 2.0, 3.0, .scale = 2.0);";

      expect(read(source).preview.zoom).toBe(1);
      expect(importPawn(source).issues.map(issue => [issue.code, issue.message])).toEqual([
        [EPawnIssueCode.UNEXPECTED_ARGUMENT, "The function has no parameter named scale. What is passed under that name is not read."],
      ]);
    });

    it("should tell of a call that passes more than the function takes, and read what it takes", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawFont(td, 2, 3);";

      expect(read(source).font).toBe(EFont.MENU);
      expect(importPawn(source).issues.map(issue => [issue.code, issue.message, source.slice(issue.range?.start, issue.range?.end)])).toEqual([
        [EPawnIssueCode.UNEXPECTED_ARGUMENT, "The call passes 2 arguments where the function takes 1. The ones beyond are not read.", "TextDrawFont(td, 2, 3)"],
      ]);
    });

    it("should skip the file name and the line number of the streamer plugin's natives, and no more", () => {
      const source = "td = CreateDynamicTextDraw(1.0, 2.0, \"A\");\nDynamicTextDrawFont(td, 2, \"hud.pwn\", 12);\nDynamicTextDrawSetShadow(td, 0, \"hud.pwn\", 12, 99);";

      expect(read(source)).toMatchObject({ font: EFont.MENU, shadow: 0 });
      expect(codes(source)).toEqual([EPawnIssueCode.UNEXPECTED_ARGUMENT]);
    });

    it("should tell of a call that leaves out what the function has no value for, and not read it", () => {
      const source = "td = TextDrawCreate(1.0, 2.0);\nTextDrawLetterSize(td, 0.5);\nTextDrawFont(td, );\nTextDrawSetShadow(td, _);\nTextDrawColor(td);";
      const imported = first(source);

      expect(imported.textdraw).toEqual(createTextDraw({ id: "textdraw-1", name: "td", position: { x: 1, y: 2 }, letterSize: { x: 0.5, y: DEFAULT_TEXTDRAW.letterSize.y } }));
      expect(importPawn(source).issues.map(issue => [issue.code, issue.severity, issue.message])).toEqual([
        [EPawnIssueCode.MISSING_ARGUMENT, ESeverity.ERROR, "The call passes nothing for text, which the function has no value of its own for, so nothing is read of it."],
        [EPawnIssueCode.MISSING_ARGUMENT, ESeverity.ERROR, "The call passes nothing for letter size y, which the function has no value of its own for, so nothing is read of it."],
        [EPawnIssueCode.MISSING_ARGUMENT, ESeverity.ERROR, "The call passes nothing for font, which the function has no value of its own for, so nothing is read of it."],
        [EPawnIssueCode.MISSING_ARGUMENT, ESeverity.ERROR, "The call passes nothing for shadow, which the function has no value of its own for, so nothing is read of it."],
        [EPawnIssueCode.MISSING_ARGUMENT, ESeverity.ERROR, "The call passes nothing for color, which the function has no value of its own for, so nothing is read of it."],
      ]);
    });
  });

  describe("names that are too long", () => {
    it("should have an underscore for the two colons a script writes for one", () => {
      const { issues, textdraws } = importPawn("#define JB:: JB_\nnew Text:JB::Logo[2];\nJB::Logo[1] = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawFont(JB::Logo[1], 2);");

      expect(issues).toEqual([]);
      expect(textdraws).toMatchObject([{ textdraw: { name: "JB_Logo_1", font: EFont.MENU }, handle: { text: "JB::Logo[1]", variable: "JB::Logo" }, home: { declaration: "new Text:JB::Logo[2]", array: { place: 1, size: 2 } } }]);
    });

    it("should be cut where the names of one variable are the same, so that what tells its TextDraws apart is in each", () => {
      const source = ["CALL", "RAISE", "FOLD"].map(choice => `PokerData[playerid][E_PLAYER_CHOICES_TEXTDRAWS][${choice}] = CreatePlayerTextDraw(playerid, 1.0, 2.0, "A");`).join("\n");

      expect(importPawn(source).textdraws.map(({ textdraw }) => textdraw.name)).toEqual(["PokerData_E_PLAYER_CHOICE_CALL", "PokerData_E_PLAYER_CHOICE_RAISE", "PokerData_E_PLAYER_CHOICE_FOLD"]);
    });
  });

  describe("handles", () => {
    it("should follow a handle whatever its shape and its spacing", () => {
      const source = [
        "g_Hud[playerid][E_HUD_CLOCK] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");",
        "PlayerTextDrawFont(playerid, g_Hud[ playerid ][ E_HUD_CLOCK ], 2);",
        "PlayerTextDrawSetShadow(playerid, PlayerText:g_Hud[playerid]\n\t[E_HUD_CLOCK], 0);",
      ].join("\n");

      expect(read(source)).toMatchObject({ font: EFont.MENU, shadow: 0 });
      expect(importPawn(source).unattributed).toEqual([]);
    });

    it("should tell two elements of one array apart", () => {
      const { textdraws } = importPawn("td[0] = TextDrawCreate(1.0, 2.0, \"A\");\ntd[1] = TextDrawCreate(1.0, 2.0, \"B\");\nTextDrawFont(td[1], 3);\nTextDrawFont(td[0], 2);");

      expect(textdraws.map(({ textdraw }) => [textdraw.name, textdraw.font])).toEqual([["td_0", EFont.MENU], ["td_1", EFont.PRICEDOWN]]);
    });

    it("should take the index that is the player for the same one under any name", () => {
      const source = "hud[playerid][3] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");\nstock Style(pid) { PlayerTextDrawFont(pid, hud[pid][3], 2); }\nstock ShowAll() { for (new i; i < MAX_PLAYERS; i++) PlayerTextDrawShow(i, hud[i][3]); }";
      const imported = first(source);

      expect(imported.textdraw.font).toBe(EFont.MENU);
      expect(imported.calls.map(call => call.call)).toEqual([EPawnCall.SETTER, EPawnCall.SHOW]);
      expect(importPawn(source).unattributed).toEqual([]);
    });

    it("should take a TextDraw that is created for a number and used for a name for one of that player, and tell of it once", () => {
      for (const source of [
        "td[playerid] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, td[playerid], 2);\nPlayerTextDrawSetShadow(playerid, td[playerid], 0);",
        "#define OWNER 0\ntd[playerid] = CreatePlayerTextDraw(OWNER, 1.0, 2.0, \"A\");\nstock Style(id) { PlayerTextDrawFont(id, td[id], 2); PlayerTextDrawSetShadow(id, td[id], 0); }",
        "td = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, td, 2);\nPlayerTextDrawSetShadow(playerid, td, 0);",
        "td[0] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, td[playerid], 2);\nPlayerTextDrawSetShadow(playerid, td[playerid], 0);",
        "td[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(0, td[0], 2);\nPlayerTextDrawSetShadow(0, td[0], 0);",
      ]) {
        const { issues, textdraws, unattributed } = importPawn(source);

        expect(textdraws[0]?.textdraw).toMatchObject({ name: "td", font: EFont.MENU, shadow: 0 });
        expect(unattributed).toEqual([]);
        expect(issues.map(issue => [issue.code, issue.isGuess, issue.textdrawId])).toEqual([[EPawnIssueCode.PLAYER_MISMATCH, true, "textdraw-1"]]);
      }

      expect(importPawn("td[playerid] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, td[playerid], 2);").issues[0]?.message).toBe("td[playerid] is created for player 0, and PlayerTextDrawFont is for playerid. The two are taken for one player.");
    });

    it("should tell the places of an array apart whatever its players are called", () => {
      const { textdraws, unattributed } = importPawn("td[playerid][0] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\ntd[playerid][1] = CreatePlayerTextDraw(0, 1.0, 2.0, \"B\");\nPlayerTextDrawFont(id, td[id][1], 2);\nPlayerTextDrawFont(id, td[id][0], 3);\nPlayerTextDrawFont(id, td[id][i], 0);\nPlayerTextDrawFont(id, td[id][2], 0);");

      expect(textdraws.map(({ textdraw }) => [textdraw.name, textdraw.font])).toEqual([["td_0", EFont.PRICEDOWN], ["td_1", EFont.MENU]]);
      expect(unattributed).toHaveLength(2);
    });

    it("should say of two players that are given as different numbers that they are not the same one", () => {
      const { issues, textdraws, unattributed } = importPawn("td[0] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\ntd[1] = CreatePlayerTextDraw(1, 1.0, 2.0, \"B\");\nPlayerTextDrawFont(0, td[0], 2);\nPlayerTextDrawFont(1, td[1], 3);\nPlayerTextDrawFont(2, td[2], 0);");

      expect(textdraws.map(({ textdraw }) => [textdraw.text, textdraw.font])).toEqual([["A", EFont.MENU], ["B", EFont.PRICEDOWN]]);
      expect(unattributed).toHaveLength(1);
      expect(issues.map(issue => [issue.code, issue.message])).toEqual([[EPawnIssueCode.UNATTRIBUTED_CALL, "PlayerTextDrawFont is for player 2, and the code creates td[0] for player 0. They are not the same player, so it is not for that TextDraw."]]);
    });

    it("should not take another index for the player", () => {
      const source = "hud[playerid][3] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, hud[other][3], 2);";

      expect(read(source).font).toBe(DEFAULT_TEXTDRAW.font);
      expect(importPawn(source).unattributed.map(call => call.name)).toEqual(["PlayerTextDrawFont"]);
    });

    it("should find a setter that stands in another function than the create, even before it", () => {
      const source = "stock Style() { TextDrawFont(gLogo, 2); TextDrawSetOutline(gLogo, 1); }\npublic OnGameModeInit() { gLogo = TextDrawCreate(1.0, 2.0, \"A\"); }";

      expect(read(source)).toMatchObject({ font: EFont.MENU, outline: 1 });
      expect(first(source).calls.every(call => call.isApplied)).toBe(true);
    });

    it("should give a setter to the nearest create before it in its function when a handle is created twice", () => {
      const source = "public A()\n{\n\ttd = TextDrawCreate(1.0, 2.0, \"A\");\n\tTextDrawFont(td, 2);\n\ttd = TextDrawCreate(1.0, 2.0, \"B\");\n\tTextDrawFont(td, 3);\n}";

      expect(importPawn(source).textdraws.map(({ textdraw }) => [textdraw.text, textdraw.font, textdraw.name])).toEqual([["A", EFont.MENU, "td"], ["B", EFont.PRICEDOWN, "td_2"]]);
    });

    it("should give a setter in another function to the last create of the handle in the code", () => {
      const source = "A() { td = TextDrawCreate(1.0, 2.0, \"A\"); }\nB() { td = TextDrawCreate(1.0, 2.0, \"B\"); }\nC() { TextDrawFont(td, 3); }";

      expect(importPawn(source).textdraws.map(({ textdraw }) => [textdraw.text, textdraw.font])).toEqual([["A", DEFAULT_TEXTDRAW.font], ["B", EFont.PRICEDOWN]]);
    });

    it("should keep a call for a handle the code does not create among the calls that belong to no TextDraw", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawFont(other, 2);";
      const { issues, unattributed } = importPawn(source);

      expect(unattributed).toEqual([{
        call: EPawnCall.SETTER,
        property: EPawnProperty.FONT,
        name: "TextDrawFont",
        range: { start: 36, end: 58 },
        arguments: [{ argument: EPawnArgument.FONT, source: "2", range: { start: 56, end: 57 }, isLocked: false }],
        isApplied: false,
      }]);
      expect(issues).toEqual([{
        code: EPawnIssueCode.UNATTRIBUTED_CALL,
        severity: ESeverity.WARNING,
        textdrawId: null,
        range: { start: 36, end: 58 },
        isGuess: false,
        message: "TextDrawFont is for other, which the code does not create.",
      }]);
    });

    it("should say of a call for whichever TextDraw the running script picks that the code does not tell which, and not that it creates none", () => {
      const source = [
        "enum { CLOCK, MONEY }",
        "hud[playerid][CLOCK] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");",
        "for (new i; i < 2; i++) PlayerTextDrawFont(playerid, hud[playerid][ i ], 2);",
        "PlayerTextDrawFont(pid, hud[pid][tmp + 1], 2);",
        "PlayerTextDrawFont(playerid, hud[playerid][MONEY], 2);",
        "PlayerTextDrawFont(playerid, hud[playerid], 2);",
        "PlayerTextDrawFont(playerid, other[playerid][i], 2);",
      ].join("\n");

      expect(importPawn(source).issues.map(({ message }) => message)).toEqual([
        "The code does not tell which TextDraw hud[playerid][ i ] is, so nothing is read of PlayerTextDrawFont.",
        "The code does not tell which TextDraw hud[pid][tmp + 1] is, so nothing is read of PlayerTextDrawFont.",
        "PlayerTextDrawFont is for hud[playerid][MONEY], which the code does not create.",
        "PlayerTextDrawFont is for hud[playerid], which the code does not create.",
        "PlayerTextDrawFont is for other[playerid][i], which the code does not create.",
      ]);
    });

    it("should give a TextDraw the setters that give its place as another word for the same number", () => {
      const { textdraws, unattributed } = importPawn("enum { CLOCK, MONEY }\nhud[playerid][MONEY] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, hud[playerid][1], 2);\nPlayerTextDrawSetShadow(i, hud[i][CLOCK + 1], 0);");

      expect(unattributed).toEqual([]);
      expect(textdraws[0]?.textdraw).toMatchObject({ font: EFont.MENU, shadow: 0 });
    });

    it("should keep a call whose handle is not a variable among the calls that belong to no TextDraw", () => {
      const source = "TextDrawFont(GetHud(playerid), font);\nPlayerTextDrawShow(playerid);\nTextDrawColor(td + 1, 5);";
      const { issues, textdraws, unattributed } = importPawn(source);

      expect(textdraws).toEqual([]);
      expect(unattributed.map(call => call.name)).toEqual(["TextDrawFont", "PlayerTextDrawShow", "TextDrawColor"]);
      expect(issues.map(issue => [issue.code, issue.message])).toEqual([
        [EPawnIssueCode.UNATTRIBUTED_CALL, "TextDrawFont is not given a variable for a handle, so the TextDraw it is for cannot be told."],
        [EPawnIssueCode.UNATTRIBUTED_CALL, "PlayerTextDrawShow is not given a variable for a handle, so the TextDraw it is for cannot be told."],
        [EPawnIssueCode.UNATTRIBUTED_CALL, "TextDrawColor is not given a variable for a handle, so the TextDraw it is for cannot be told."],
      ]);
    });

    it("should keep a create whose result is kept in no variable among the calls that belong to no TextDraw", () => {
      const source = "stock Text:Make() { return TextDrawCreate(1.0, 2.0, \"A\"); }";
      const { issues, textdraws, unattributed } = importPawn(source);

      expect(textdraws).toEqual([]);
      expect(unattributed.map(call => [call.call, call.name, call.arguments.length])).toEqual([[EPawnCall.CREATE, "TextDrawCreate", 3]]);
      expect(issues.map(issue => [issue.code, issue.message])).toEqual([
        [EPawnIssueCode.UNATTRIBUTED_CALL, "TextDrawCreate creates a TextDraw and keeps its handle in no variable the code shows, so no call can be told to be for it."],
      ]);
    });
  });

  describe("which calls count", () => {
    it("should let the last setter of a property win in the function that creates, and keep both", () => {
      const imported = first("td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawSetShadow(td, 0);\nTextDrawFont(td, 2);\nTextDrawSetShadow(td, 1);");

      expect(imported.textdraw.shadow).toBe(1);
      expect(imported.calls.map(call => [call.property, call.isApplied])).toEqual([[EPawnProperty.SHADOW, false], [EPawnProperty.FONT, true], [EPawnProperty.SHADOW, true]]);
      expect(imported.explicit).toEqual([EPawnProperty.FONT, EPawnProperty.SHADOW]);
    });

    it("should keep a setter that follows the show in the function that creates as a statement only", () => {
      const imported = first("f() {\n\ttd = TextDrawCreate(1.0, 2.0, \"A\");\n\tTextDrawColor(td, 1);\n\tTextDrawShowForAll(td);\n\tTextDrawColor(td, 2);\n\tTextDrawFont(td, 3);\n}");

      expect(imported.textdraw).toMatchObject({ color: 1, font: EFont.PRICEDOWN });
      expect(imported.calls.map(call => call.isApplied)).toEqual([true, false, false, true]);
    });

    it("should take the first setter of a property in another function, and keep the ones after it as statements", () => {
      const imported = first("A() { td = TextDrawCreate(1.0, 2.0, \"A\"); TextDrawColor(td, 1); }\nB() { TextDrawColor(td, 2); TextDrawFont(td, 2); }\nC() { TextDrawFont(td, 3); }");

      expect(imported.textdraw).toMatchObject({ color: 1, font: EFont.MENU });
      expect(imported.calls.map(call => call.isApplied)).toEqual([true, false, true, false]);
    });

    it("should leave the text and the position of a TextDraw to the function that creates it", () => {
      const imported = first("A() { td = TextDrawCreate(1.0, 2.0, \"A\"); TextDrawSetPos(td, 5.0, 6.0); }\nB() { TextDrawSetString(td, \"B\"); TextDrawSetPos(td, 7.0, 8.0); }");

      expect(imported.textdraw).toMatchObject({ text: "A", position: { x: 5, y: 6 } });
      expect(imported.calls.map(call => [call.call, call.isApplied])).toEqual([[EPawnCall.POSITION, true], [EPawnCall.STRING, false], [EPawnCall.POSITION, false]]);
      expect(imported.explicit).toEqual([]);
    });

    it("should write a locked argument back only while nothing read after it replaces it", () => {
      const imported = first("td = TextDrawCreate(x, 2.0, title);\nTextDrawSetString(td, \"Hello\");\nTextDrawSetPos(td, 5.0, y);\nTextDrawColor(td, color);\nTextDrawColor(td, 5);");

      expect(imported.textdraw).toMatchObject({ text: "Hello", position: { x: 5, y: 2 }, color: 5 });
      expect(imported.verbatim).toEqual({ [EPawnArgument.Y]: "y" });
    });
  });

  describe("declarations", () => {
    it("should find where the variable of a TextDraw is declared, with its tag and its sizes", () => {
      const source = "new Text:gLogo;\nstatic PlayerText: hud[MAX_PLAYERS][4];\nnew bare;\ngLogo = TextDrawCreate(1.0, 2.0, \"A\");\nhud[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");\nbare = TextDrawCreate(1.0, 2.0, \"C\");";

      expect(importPawn(source).textdraws.map(imported => imported.declaration)).toEqual([
        { text: "new Text:gLogo", tag: "Text", range: { start: 0, end: 14 } },
        { text: "static PlayerText: hud[MAX_PLAYERS][4]", tag: "PlayerText", range: { start: 16, end: 54 } },
        { text: "new bare", tag: null, range: { start: 56, end: 64 } },
      ]);
    });

    it("should find a variable behind others that are given values, as a script declares what it starts with", () => {
      const source = "enum E_LABEL { bool:isOn, Float:y }\n\nstatic\nFloat:x [MAX_PLAYERS] = {120.0, ...},\nPlayerText:\ttd\t[MAX_PLAYERS] = {PlayerText:INVALID_TEXT_DRAW, ...},\ncount;\ntd[playerid] = CreatePlayerTextDraw(playerid, x[playerid], 2.0, \"A\");";

      expect(first(source).declaration).toMatchObject({ text: "PlayerText:\ttd\t[MAX_PLAYERS]", tag: "PlayerText" });
      expect(first(source).home.declaration).toBe("static PlayerText:td[MAX_PLAYERS] = {PlayerText:INVALID_TEXT_DRAW, ...}");
    });

    it("should find a variable that is declared with its create, and one declared behind another", () => {
      const source = "new Text:a, Text:b[2], c;\nf() {\n\tnew Text:d = TextDrawCreate(1.0, 2.0, \"D\");\n\tb[1] = TextDrawCreate(1.0, 2.0, \"B\");\n\tc = TextDrawCreate(1.0, 2.0, \"C\");\n}";

      expect(importPawn(source).textdraws.map(imported => imported.declaration?.text)).toEqual(["new Text:d", "Text:b[2]", "c"]);
    });

    it("should give the same declaration to every TextDraw of one array", () => {
      const source = "new Text:td[2];\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");\ntd[1] = TextDrawCreate(1.0, 2.0, \"B\");";
      const [one, other] = importPawn(source).textdraws;

      expect(one?.declaration).toEqual({ text: "new Text:td[2]", tag: "Text", range: { start: 0, end: 14 } });
      expect(other?.declaration).toEqual(one?.declaration);
    });

    it("should find none for a variable the code does not declare", () => {
      expect(first("td = TextDrawCreate(1.0, 2.0, \"A\");").declaration).toBeNull();
      expect(first("stock Make(Text:td) { td = TextDrawCreate(1.0, 2.0, \"A\"); }").declaration).toBeNull();
      expect(first("#define DECLARE new Text:td\ntd = TextDrawCreate(1.0, 2.0, \"A\");").declaration).toBeNull();
      expect(first("Other(a, td);\ntd = TextDrawCreate(1.0, 2.0, \"A\");").declaration).toBeNull();
    });
  });

  describe("what the code is around a create", () => {
    it("should tell of a create that runs in a loop, and read it as one TextDraw", () => {
      const source = "for (new i; i < 5; i++)\n{\n\tslot[playerid][i] = CreatePlayerTextDraw(playerid, 100.0 + i * 20.0, 50.0, \"_\");\n}";
      const { issues, textdraws } = importPawn(source);

      expect(textdraws.map(({ textdraw }) => textdraw.name)).toEqual(["slot_i"]);
      expect(issues.map(issue => [issue.code, issue.textdrawId, issue.message])).toEqual([
        [EPawnIssueCode.CREATE_IN_LOOP, "textdraw-1", "slot[playerid][i] is created in a loop, so the one statement makes several TextDraws. It is read as one."],
        [EPawnIssueCode.COMPUTED_ARGUMENT, "textdraw-1", "The value of position x is not in the code: it is given as 100.0 + i * 20.0. It is kept as written."],
      ]);
    });

    it("should tell of a create that runs under a condition", () => {
      const source = "if (IsPlayerAdmin(playerid)) { td[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\"); }";

      expect(importPawn(source).issues.map(issue => [issue.code, issue.message, source.slice(issue.range?.start, issue.range?.end)])).toEqual([
        [EPawnIssueCode.CONDITIONAL_CREATE, "td[playerid] is created under a condition the script decides while it runs, so it is not always made.", "CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\")"],
      ]);
    });

    it("should tell of neither for a create that always runs once", () => {
      expect(codes("public OnGameModeInit()\n{\n\tif (x) { Other(); }\n\ttd = TextDrawCreate(1.0, 2.0, \"A\");\n\treturn 1;\n}")).toEqual([]);
    });
  });

  describe("code that is cut short or is not Pawn", () => {
    it("should tell of a call whose parenthesis is never closed, and read the calls before it", () => {
      const source = "td = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawFont(td, 2";

      expect(read(source).font).toBe(DEFAULT_TEXTDRAW.font);
      expect(importPawn(source).issues).toEqual([{
        code: EPawnIssueCode.UNBALANCED_CALL,
        severity: ESeverity.WARNING,
        textdrawId: null,
        range: { start: 36, end: 48 },
        isGuess: false,
        message: "The parenthesis that TextDrawFont opens is never closed, so the call is not read.",
      }]);
    });

    it("should pass on what the pieces of the code tell: a comment or a string that is never closed", () => {
      expect(codes("td = TextDrawCreate(1.0, 2.0, \"A\");\n/* open")).toEqual([EPawnIssueCode.UNTERMINATED_COMMENT]);
      expect(codes("td = TextDrawCreate(1.0, 2.0, \"A);\nTextDrawFont(td, 2);")).toEqual([EPawnIssueCode.UNBALANCED_CALL, EPawnIssueCode.UNTERMINATED_STRING, EPawnIssueCode.UNATTRIBUTED_CALL]);
    });

    it("should list the issues in the order they stand in the code", () => {
      const { issues } = importPawn("TextDrawFont(a, 1);\ntd = TextDrawCreate(x, 2.0, \"A\");\nTextDrawFont(b, 1);\nTextDrawColor(td, c);");

      expect(issues.map(issue => issue.range?.start)).toEqual([0, 40, 54, 92]);
    });

    it("should read nothing of code that changes the compiler's escape character, and say so", () => {
      const source = "#pragma ctrlchar '^'\ntd = TextDrawCreate(1.0, 2.0, \"A^\"B\");";

      expect(importPawn(source)).toEqual({
        textdraws: [],
        defines: [],
        unattributed: [],
        issues: [{
          code: EPawnIssueCode.ESCAPE_CHARACTER_CHANGED,
          severity: ESeverity.ERROR,
          textdrawId: null,
          range: { start: 0, end: 16 },
          isGuess: false,
          message: "The code changes the compiler's escape character with #pragma ctrlchar, so its strings cannot be told apart without guessing. Nothing of it is read.",
        }],
      });
    });

    it("should not take the word in another place for that order", () => {
      expect(importPawn("// #pragma ctrlchar\nnew ctrlchar;\n#pragma tabsize 4\ntd = TextDrawCreate(1.0, 2.0, \"A\");").textdraws).toHaveLength(1);
    });

    it("should find no TextDraw in code that creates none", () => {
      const empty: IPawnImport = { textdraws: [], defines: [], unattributed: [], issues: [] };

      expect(importPawn("")).toEqual(empty);
      expect(importPawn("main() { print(\"Hello\"); }")).toEqual(empty);
      expect(importPawn("{\"name\": \"not pawn\", \"list\": [1, 2, 3]}")).toEqual(empty);
    });

    it("should not fail on code that is larger or nested deeper than any script", () => {
      const deep = `td = TextDrawCreate(${"(".repeat(20000)}1.0${")".repeat(20000)}, 2.0, "${"a".repeat(300000)}");`;
      const wide = Array.from({ length: 3000 }, (_, index) => `td[${index}] = TextDrawCreate(1.0, 2.0, "A");\nTextDrawFont(td[${index}], 2);`).join("\n");

      expect(importPawn(deep).textdraws[0]?.verbatim).toHaveProperty(["position.x"]);
      expect(importPawn(deep).textdraws[0]?.textdraw.text).toHaveLength(300000);
      expect(importPawn(wide).textdraws).toHaveLength(3000);
      expect(importPawn(`${"{".repeat(50000)}td = TextDrawCreate(1.0, 2.0, "A");`).textdraws).toHaveLength(1);
    });

    it("should never fail, whatever it is given", () => {
      const pieces = ["TextDrawCreate", "(", ")", "[", "]", "{", "}", "=", ",", ";", "\"", "'", "\\", "/*", "//", "\n", "td", "1.0", "#define", "enum", "const", ".", ":", "_", "-", "playerid", "PlayerTextDrawFont", "CreatePlayerTextDraw", "#", "!", "new", " "];
      let seed = 7;

      for (let round = 0; round < 400; round++) {
        const source = Array.from({ length: 30 }, () => {
          seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;

          return pieces[seed % pieces.length];
        }).join("");

        expect(() => importPawn(source), source).not.toThrow();
      }
    });
  });

  describe("the colors by their names", () => {
    const CODE = [
      "#define COLOR_GOLD 0xF2C14EFF",
      "#define COLOR_UNUSED 0x12345678",
      "const PANEL = 0x10141FFF;",
      "#define HUD_SIZE 20",
      "gBack = TextDrawCreate(HUD_SIZE, 10.0, \"_\");",
      "TextDrawBoxColor(gBack, (PANEL & 0xFFFFFF00) | 0xE0);",
      "TextDrawColor(gBack, 0xF2C14EFF);",
      "gTitle = TextDrawCreate(10.0, 10.0, \"Shop\");",
      "TextDrawColor(gTitle, COLOR_GOLD);",
      "TextDrawBackgroundColor(gTitle, COLOR_MISSING);",
    ].join("\n");

    it("should be told with what they come to, those that are used alone, and nothing said of them", () => {
      const { defines, issues, textdraws } = importPawn(CODE);

      expect(defines).toEqual([{ key: "COLOR_GOLD", name: "COLOR_GOLD", value: 0xF2C14EFF, heading: "" }, { key: "PANEL", name: "PANEL", value: 0x10141FFF, heading: "" }]);
      expect(textdraws.map(({ named }) => named)).toEqual([{ [EPawnArgument.BOX_COLOR]: { define: "PANEL", alpha: 0xE0 } }, { [EPawnArgument.COLOR]: { define: "COLOR_GOLD" } }]);
      expect(textdraws.map(({ textdraw: { boxColor, color } }) => [color, boxColor])).toEqual([[0xF2C14EFF, 0x10141FE0], [0xF2C14EFF, 0x80808080]]);
      // One the code does not define is what it was: computed.
      expect(textdraws[1]?.verbatim).toEqual({ [EPawnArgument.BACKGROUND_COLOR]: "COLOR_MISSING" });
      expect(issues.map(({ code }) => code)).toEqual([EPawnIssueCode.COMPUTED_ARGUMENT]);
    });

    it("should be none where the code gives a name two meanings, nor where a later call gives a number", () => {
      const read = (before: string, after: string = ""): unknown => importPawn(`${before}\ntd = TextDrawCreate(1.0, 2.0, "A");\nTextDrawColor(td, X);${after}`).textdraws[0]?.named;

      expect(read("#define X 1")).toEqual({ [EPawnArgument.COLOR]: { define: "X" } });
      expect(read("#if A\n#define X 1\n#else\n#define X 2\n#endif")).toEqual({});
      expect(read("#define X 1", "TextDrawColor(td, 5);")).toEqual({});
      expect(read("#define X 1\n#define Y 2", "TextDrawColor(td, Y);")).toEqual({ [EPawnArgument.COLOR]: { define: "Y" } });
    });

    it("should be written again as they were read", () => {
      const { defines, textdraws } = importPawn(CODE.replace("TextDrawBackgroundColor(gTitle, COLOR_MISSING);", ""));
      const names = toColorNames(defines.map(({ name }) => name));
      const { code, issues } = exportPawn(textdraws.map(({ textdraw }) => textdraw), {
        target: EPawnTarget.SAMP,
        comments: false,
        defines: defines.map((define, index) => ({ ...define, name: names[index] ?? "" })),
        named: Object.fromEntries(textdraws.map(({ named, textdraw }) => [textdraw.id, named])),
      });

      expect(issues).toEqual([]);
      expect(code).toContain("#define COLOR_GOLD 0xF2C14EFF\n#define PANEL 0x10141FFF\n");
      expect(code).toContain("TextDrawColor(gTitle, COLOR_GOLD);");
      expect(importPawn(code).defines).toEqual(defines);
      expect(importPawn(code).textdraws.map(({ named }) => named)).toEqual(textdraws.map(({ named }) => named));
    });
  });
});
