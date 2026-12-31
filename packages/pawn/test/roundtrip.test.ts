import type { ITextDraw } from "@satd/model";

import type { IPawnHome } from "../src/types/home.type.ts";
import type { IPawnImport } from "../src/types/import.type.ts";

import { decodeText, encodeText } from "@satd/fonts";
import { createTextDraw, DEFAULT_TEXTDRAW, EAlignment, EFont, EScope, validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EAccentStyle, EColorStyle, EFloatStyle, ELineEnding, EPawnIssueCode, EPawnTarget, ESetterPolicy, EVariableShape, exportPawn, importPawn } from "../src/index.ts";
import { ADRI1 } from "./fixtures/adri1.fixture.ts";
import { GAMEMODE } from "./fixtures/gamemode.fixture.ts";
import { IPLEOMAX } from "./fixtures/ipleomax.fixture.ts";
import { NEXOR } from "./fixtures/nexor.fixture.ts";
import { NICKK } from "./fixtures/nickk.fixture.ts";
import { LEONARDO541, PAWN_PLAYGROUND, WEB_DESIGNER } from "./fixtures/web.fixture.ts";
import { ZAMAROHT } from "./fixtures/zamaroht.fixture.ts";



/**
 * @description
 * A piece of code in the shape of one tool, with the options that write that shape
 */
interface ICase {

  /**
   * @description
   * The tool the code is in the shape of
   */
  readonly tool: string;

  /**
   * @description
   * The code
   */
  readonly source: string;

  /**
   * @description
   * The options that match the shape
   */
  readonly options: Parameters<typeof exportPawn>[1];

  /**
   * @description
   * How many TextDraws the code creates
   */
  readonly count: number;

  /**
   * @description
   * Whether the options write the calls of the code back character for character.
   * Where they do not, the code writes a value another way than its target does, such as true for 1.
   */
  readonly isExact: boolean;

  /**
   * @description
   * The issues reading the code gives, none for most
   */
  readonly issues: ReadonlyArray<string>;
}

/**
 * @description
 * The shapes of the existing editors, and of a gamemode written by hand
 */
const CASES: ReadonlyArray<ICase> = [
  {
    tool: "Zamaroht's editor",
    source: ZAMAROHT,
    options: { target: EPawnTarget.SAMP, floatStyle: EFloatStyle.CLASSIC, colorStyle: EColorStyle.DECIMAL, lineEnding: ELineEnding.CRLF },
    count: 3,
    isExact: true,
    issues: [],
  },
  {
    tool: "iPLEOMAX's editor",
    source: IPLEOMAX,
    options: { target: EPawnTarget.SAMP, floatStyle: EFloatStyle.CLASSIC, colorStyle: EColorStyle.DECIMAL, lineEnding: ELineEnding.CRLF },
    count: 3,
    isExact: false,
    issues: [],
  },
  {
    tool: "adri1's TDEditor",
    source: ADRI1,
    options: { target: EPawnTarget.SAMP, variables: EVariableShape.ARRAY, globalArray: "TDEditor_TD", playerArray: "TDEditor_PTD", floatStyle: EFloatStyle.CLASSIC, colorStyle: EColorStyle.DECIMAL, lineEnding: ELineEnding.CRLF },
    count: 4,
    isExact: false,
    issues: [],
  },
  {
    tool: "Nickk's editor",
    source: NICKK,
    options: { target: EPawnTarget.SAMP, variables: EVariableShape.ARRAY, globalArray: "PublicTD", playerArray: "PlayerTD", floatStyle: EFloatStyle.CLASSIC, colorStyle: EColorStyle.DECIMAL },
    count: 3,
    isExact: true,
    issues: [],
  },
  {
    tool: "Nexor's editor",
    source: NEXOR,
    options: { target: EPawnTarget.SAMP, variables: EVariableShape.ARRAY, globalArray: "Text_Global", playerArray: "Text_Player", floatStyle: EFloatStyle.FIXED, decimals: 3, colorStyle: EColorStyle.DECIMAL },
    count: 3,
    isExact: true,
    issues: [],
  },
  {
    tool: "Leonardo541's editor",
    source: LEONARDO541,
    options: { target: EPawnTarget.SAMP, lineEnding: ELineEnding.CRLF },
    count: 2,
    isExact: false,
    issues: [],
  },
  {
    tool: "the web designer",
    source: WEB_DESIGNER,
    options: { target: EPawnTarget.SAMP, variables: EVariableShape.ARRAY, globalArray: "shop_global", playerArray: "shop_player", indent: "    " },
    count: 3,
    isExact: false,
    issues: [],
  },
  {
    tool: "pawn-playground",
    source: PAWN_PLAYGROUND,
    options: { target: EPawnTarget.OPEN_MP, variables: EVariableShape.ARRAY, playerArray: "Painel", floatStyle: EFloatStyle.FIXED, decimals: 3 },
    count: 2,
    isExact: true,
    issues: [EPawnIssueCode.UNATTRIBUTED_CALL, EPawnIssueCode.UNATTRIBUTED_CALL, EPawnIssueCode.UNATTRIBUTED_CALL],
  },
  {
    tool: "a gamemode written by hand",
    source: GAMEMODE,
    options: { target: EPawnTarget.OPEN_MP },
    count: 4,
    isExact: false,
    issues: [EPawnIssueCode.COMPUTED_ARGUMENT, EPawnIssueCode.COMPUTED_ARGUMENT, EPawnIssueCode.UNATTRIBUTED_CALL, EPawnIssueCode.UNATTRIBUTED_CALL],
  },
];

/**
 * @description
 * Write what was read back with the options that match it: the setters the code has, in its order, the
 * arguments the TextDraws do not hold as they are written, and no setter the code leaves to the server's default
 *
 * @param imported - What was read
 * @param options - The options that match the shape of the code
 * @returns The code
 */
function write(imported: IPawnImport, options: ICase["options"]): ReturnType<typeof exportPawn> {
  return exportPawn(imported.textdraws.map(({ textdraw }) => textdraw), {
    unknownDefaults: false,
    ...options,
    explicit: Object.fromEntries(imported.textdraws.map(({ explicit, textdraw }) => [textdraw.id, explicit])),
    verbatim: Object.fromEntries(imported.textdraws.map(({ textdraw, verbatim }) => [textdraw.id, verbatim])),
  });
}

/**
 * @description
 * List the calls that create and set TextDraws in a piece of code, each as written without what stands around it
 *
 * @param source - The code
 * @returns The calls, one for each line that makes one
 */
function calls(source: string): Array<string> {
  return source.split(/\r?\n/).map(line => line.trim()).filter(line => /TextDraw\w*\(/.test(line) && !/^(?:new|stock|for|\/\/)|Show|Hide|Destroy/.test(line));
}

/**
 * @description
 * Tell what a piece of code makes of each TextDraw: its values, the functions that give them, and what it
 * keeps as written
 *
 * @param imported - What was read
 * @returns The essentials of each TextDraw
 */
function essentials(imported: IPawnImport): Array<unknown> {
  return imported.textdraws.map(({ calls: others, create, explicit, textdraw, verbatim }) => ({
    textdraw,
    functions: [create.name, ...others.filter(call => call.isApplied).map(call => call.name)],
    explicit,
    verbatim,
  }));
}

describe("the round trip", () => {
  describe.each(CASES)("of code in the shape of $tool", ({ count, issues, options, source }) => {
    const imported = importPawn(source);
    const exported = write(imported, options);
    const again = importPawn(exported.code);

    it("should read every TextDraw of the code, with the issues it has and no other", () => {
      expect(imported.textdraws).toHaveLength(count);
      expect(imported.issues.map(issue => issue.code)).toEqual(issues);
    });

    it("should write code that has nothing to tell of", () => {
      expect(exported.issues).toEqual([]);
    });

    it("should read back from what it wrote the same TextDraws, set by the same functions", () => {
      expect(essentials(again)).toEqual(essentials(imported));
      expect(again.unattributed).toEqual([]);
    });

    it("should write the same code again from what it read back", () => {
      expect(write(again, options).code).toBe(exported.code);
    });
  });

  describe.each(CASES.filter(({ isExact }) => isExact))("of code in the shape of $tool, which the options match to the character", ({ options, source }) => {
    const imported = importPawn(source);
    const exported = write(imported, options);

    it("should write the calls of the code back character for character", () => {
      expect(calls(exported.code)).toEqual(calls(source));
    });

    it("should call the TextDraws what the code calls them", () => {
      expect(importPawn(exported.code).textdraws.map(({ handle }) => handle.text)).toEqual(imported.textdraws.map(({ handle }) => handle.text));
    });
  });

  describe.each(CASES.filter(({ tool }) => !tool.startsWith("a gamemode")))("of code in the shape of $tool, with every argument given back as written", ({ options, source }) => {
    const imported = importPawn(source);
    const sources = imported.textdraws.map(({ calls: others, create, textdraw }) => [textdraw.id, Object.fromEntries([create, ...others.filter(call => call.isApplied)].flatMap(call => call.arguments.map(argument => [argument.argument, argument.source])))]);
    const exported = exportPawn(imported.textdraws.map(({ textdraw }) => textdraw), {
      ...options,
      unknownDefaults: false,
      floatStyle: EFloatStyle.SHORTEST,
      colorStyle: EColorStyle.HEX,
      explicit: Object.fromEntries(imported.textdraws.map(({ explicit, textdraw }) => [textdraw.id, explicit])),
      verbatim: Object.fromEntries(sources),
    });

    it("should write the calls that give the TextDraws their values back character for character, whatever the style asked for", () => {
      const applied = new Set(imported.textdraws.flatMap(({ calls: others, create }) => [create, ...others.filter(call => call.isApplied)]).map(call => source.slice(call.range.start, call.range.end)));
      const written = calls(exported.code).map(call => call.replace(/;$/, "").replace(/^[^=(]+ = /, ""));

      expect(written).toHaveLength(applied.size);
      expect(written.filter(call => !applied.has(call))).toEqual([]);
    });

    it("should tell of no float a style does not hold, since none is written from its value", () => {
      expect(exported.issues).toEqual([]);
    });
  });

  it("should read from the shape of each editor what that editor's project held", () => {
    const [welcome, box, rules] = importPawn(ZAMAROHT).textdraws.map(({ textdraw }) => textdraw);

    expect(welcome).toEqual(createTextDraw({ id: "textdraw-1", name: "Textdraw0", text: "Welcome to the server", position: { x: 320, y: 100 }, alignment: EAlignment.CENTER, letterSize: { x: 0.5, y: 1 }, color: 0xFFFFFFFF, shadow: 1 }));
    expect(box).toMatchObject({ text: "_", useBox: true, boxColor: 150, textSize: { x: 390, y: 0 }, letterSize: { x: Math.fround(0.479999), y: Math.fround(3.2) } });
    expect(rules).toMatchObject({ alignment: EAlignment.RIGHT, backgroundColor: 0xFF000000, color: 0xFFFF00FF, font: EFont.PRICEDOWN, outline: 1, proportional: false, selectable: true, shadow: 2 });
  });

  it("should give what an editor leaves out the engine's default, not the editor's own", () => {
    const [, usebox] = importPawn(IPLEOMAX).textdraws.map(({ textdraw }) => textdraw);
    const [, sprite] = importPawn(WEB_DESIGNER).textdraws.map(({ textdraw }) => textdraw);

    expect(usebox).toMatchObject({ backgroundColor: 0x000000FF, proportional: true });
    expect(sprite).toMatchObject({ font: EFont.SPRITE, shadow: 2, proportional: true, letterSize: DEFAULT_TEXTDRAW.letterSize });
  });

  it("should take the scope from the function that creates, whatever tag the variable is declared with", () => {
    const { textdraws } = importPawn(ADRI1);

    expect(textdraws.map(({ textdraw }) => textdraw.scope)).toEqual([EScope.GLOBAL, EScope.GLOBAL, EScope.PLAYER, EScope.PLAYER]);
    expect(textdraws[2]?.declaration).toMatchObject({ text: "new Text:TDEditor_PTD[MAX_PLAYERS][2]", tag: "Text" });
  });

  it("should keep both statements of a setter an editor writes twice, and take the value of the last", () => {
    const [box] = importPawn(ADRI1).textdraws;

    expect(box?.calls.filter(call => call.name === "TextDrawSetShadow").map(call => call.isApplied)).toEqual([false, true]);
  });

  it("should read the gamemode's constants, lock what it computes and leave its later changes as statements", () => {
    const { textdraws, unattributed } = importPawn(GAMEMODE);
    const [clock, frame, name, money] = textdraws;

    expect(clock?.textdraw).toMatchObject({ name: "g_Clock", scope: EScope.GLOBAL, position: { x: 547, y: 24 }, font: EFont.PRICEDOWN, outline: 2 });
    expect(clock?.declaration).toEqual({ text: "static Text:g_Clock", tag: "Text", range: expect.any(Object) as object });
    expect(frame?.textdraw).toMatchObject({ name: "g_Hud_E_HUD_FRAME", position: { x: 498, y: 104 }, textSize: { x: 608, y: 0 }, letterSize: { x: 0, y: Math.fround(Math.fround(11.5) * Math.fround(0.3)) } });
    expect(name?.textdraw).toMatchObject({ position: { x: 502, y: 106 }, font: EFont.MENU, color: 0xF0F0F0FF, outline: 0 });
    expect(name?.verbatim).toEqual({ text: "ReturnPlayerName(playerid)" });
    expect(money?.textdraw).toMatchObject({ position: { x: 502, y: 117.5 }, text: "$%08d", color: 0x2ECC71FF, shadow: 0 });
    expect(money?.verbatim).toEqual({ text: "\"$%08d\", GetPlayerMoney(playerid)" });
    expect(money?.calls.map(call => [call.name, call.isApplied])).toEqual([
      ["PlayerTextDrawColour", true],
      ["PlayerTextDrawSetShadow", true],
      ["PlayerTextDrawSetString", false],
      ["PlayerTextDrawColour", false],
    ]);
    expect(unattributed.map(call => call.name)).toEqual(["PlayerTextDrawSetOutline", "PlayerTextDrawShow"]);
  });

  it("should write the gamemode's computed arguments back untouched", () => {
    const { code } = write(importPawn(GAMEMODE), { target: EPawnTarget.OPEN_MP });

    expect(code).toContain("g_Hud_E_HUD_NAME[playerid] = CreatePlayerTextDraw(playerid, 502.0, 106.0, ReturnPlayerName(playerid));");
    expect(code).toContain("g_Hud_E_HUD_MONEY[playerid] = CreatePlayerTextDraw(playerid, 502.0, 117.5, \"$%08d\", GetPlayerMoney(playerid));");
  });

  describe("of what the package writes itself", () => {
    const panel = createTextDraw({ id: "textdraw-1", name: "gPanel", position: { x: 320, y: 120 }, textSize: { x: 0, y: 300 }, letterSize: { x: 0, y: 20.5 }, alignment: EAlignment.CENTER, useBox: true, boxColor: 0x00000080, shadow: 0 });
    const title = createTextDraw({ id: "textdraw-2", name: "pTitle", scope: EScope.PLAYER, text: "¿Dónde está? ~y~\"Ñandú\" 100% \\o/", position: { x: 317.8, y: 0.48 }, letterSize: { x: 0.238997, y: 1.2 }, color: 0xF5DEB3FF, outline: -1, font: EFont.GOTHIC, proportional: false });
    const icon = createTextDraw({ id: "textdraw-3", name: "gIcon", font: EFont.SPRITE, text: "hud:radar_impound", position: { x: -8.5, y: 430.125 }, textSize: { x: 16, y: 16 }, color: 0xFFFFFFFF, selectable: true });
    const car = createTextDraw({ id: "textdraw-4", name: "pCar", scope: EScope.PLAYER, font: EFont.PREVIEW, text: "_", textSize: { x: 96.5, y: 96.5 }, backgroundColor: 0, preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 0.85, vehicleColors: [3, 126] } });
    const design = [panel, title, icon, car];
    const shapes = [EVariableShape.NAMED, EVariableShape.ARRAY].flatMap(variables => [true, false].map(functions => ({ variables, functions })));
    const styles = Object.values(EPawnTarget).flatMap(target => Object.values(EColorStyle).flatMap(colorStyle => Object.values(EAccentStyle).flatMap(accents => Object.values(ELineEnding).map(lineEnding => ({ target, colorStyle, accents, lineEnding })))));

    it("should be a design the game takes as it is", () => {
      expect(validateDocument({ version: 1, name: "Design", textdraws: design, groups: [], palettes: [] })).toEqual([]);
    });

    it("should hold the floats of the design as the model does, which is as the code it writes passes them", () => {
      expect(title.position).toEqual({ x: Math.fround(317.8), y: Math.fround(0.48) });
      expect(title.letterSize).toEqual({ x: Math.fround(0.238997), y: Math.fround(1.2) });
      expect(car.preview.zoom).toBe(Math.fround(0.85));
    });

    it("should read back the design itself from every shape and style, each float the float32 the model holds", () => {
      for (const shape of shapes) {
        for (const style of styles) {
          for (const setters of Object.values(ESetterPolicy)) {
            const { code, issues } = exportPawn(design, { ...shape, ...style, setters });
            const read = importPawn(code);

            expect(issues).toEqual([]);
            expect(read.issues).toEqual([]);
            expect(read.unattributed).toEqual([]);
            expect(read.textdraws.map(({ textdraw }) => ({ ...textdraw, id: "", name: "" }))).toEqual((shape.functions ? [0, 2, 1, 3] : [0, 1, 2, 3]).map(index => ({ ...design[index], id: "", name: "" })));
          }
        }
      }
    });

    it("should read back TextDraws of every kind field for field when every setter is written, also what the game does not read of the kind", () => {
      const view = new DataView(new ArrayBuffer(4));
      let state = 0x5A7D;
      const next = (): number => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

        return state;
      };
      const float = (): number => {
        view.setUint32(0, (next() & 0x007FFFFF) | ((118 + next() % 20) << 23) | (next() % 2 << 31));

        return view.getFloat32(0);
      };
      const letters = " !%'()+,-./0123456789:;=?ABCXYZ[]_abcxyz~\u00C0\u00E9\u00F1\u00BF\\\"";
      const textdraws = Array.from({ length: 400 }, (_, index) => createTextDraw({
        id: `textdraw-${index + 1}`,
        name: `gGenerated${index}`,
        scope: next() % 2 === 0 ? EScope.GLOBAL : EScope.PLAYER,
        text: Array.from({ length: 1 + next() % 12 }, () => letters.charAt(next() % letters.length)).join(""),
        position: { x: float(), y: float() },
        letterSize: { x: float(), y: float() },
        textSize: { x: float(), y: float() },
        alignment: Object.values(EAlignment)[next() % 3],
        color: next(),
        useBox: next() % 2 === 0,
        boxColor: next(),
        shadow: next() % 256 - 128,
        outline: next() % 256 - 128,
        backgroundColor: next(),
        font: Object.values(EFont)[next() % 6],
        proportional: next() % 2 === 0,
        selectable: next() % 2 === 0,
        preview: { model: next() % 65536 - 32768, rotation: { x: float(), y: float(), z: float() }, zoom: float(), vehicleColors: [next() % 65536 - 32768, next() % 65536 - 32768] },
      }));

      for (const target of Object.values(EPawnTarget)) {
        const { code, issues } = exportPawn(textdraws, { target, setters: ESetterPolicy.ALL });
        const read = importPawn(code);

        expect(issues).toEqual([]);
        expect(read.issues).toEqual([]);
        expect(read.textdraws.map(({ textdraw }) => textdraw)).toEqual(textdraws);
      }
    });

    it("should write every byte a text can hold as the fonts give it, and read the same text back", () => {
      const bytes = Array.from({ length: 255 }, (_, index) => index + 1);
      const all = createTextDraw({ id: "textdraw-1", name: "gAll", text: decodeText(bytes) });

      for (const accents of Object.values(EAccentStyle)) {
        const { code, issues } = exportPawn([all], { accents });
        const read = importPawn(code);

        expect(issues).toEqual([]);
        expect(read.textdraws.map(({ textdraw }) => textdraw)).toEqual([all]);
        expect(read.issues.map(issue => issue.code)).toEqual([EPawnIssueCode.UNKNOWN_BYTE]);
        expect(encodeText(read.textdraws[0]?.textdraw.text ?? "")).toEqual({ bytes, unencodable: [] });
      }
    });

    it("should read back the design from the short name of the setter of a preview's vehicle colors as from the long one", () => {
      const short = exportPawn(design, { longNames: false });
      const read = importPawn(short.code);

      expect(short.code).toContain("PlayerTextDrawSetPreviewVehCol(playerid, pCar[playerid], 3, 126);");
      expect(short.issues).toEqual([]);
      expect(read.issues).toEqual([]);
      expect(read.textdraws.map(({ textdraw }) => textdraw)).toEqual(design);
      expect(read.textdraws.map(({ textdraw }) => textdraw)).toEqual(importPawn(exportPawn(design).code).textdraws.map(({ textdraw }) => textdraw));
    });

    it("should read back the names of the design when each TextDraw has a variable of its own", () => {
      const names = (functions: boolean): Array<string> => importPawn(exportPawn(design, { functions }).code).textdraws.map(({ textdraw }) => textdraw.name);

      expect(names(false)).toEqual(["gPanel", "pTitle", "gIcon", "pCar"]);
      expect(names(true)).toEqual(["gPanel", "gIcon", "pTitle", "pCar"]);
    });

    it("should read back the declaration it writes for each shape", () => {
      const declared = (variables: "named" | "array"): Array<string | undefined> => importPawn(exportPawn(design, { variables }).code).textdraws.map(imported => imported.declaration?.text);

      expect(declared(EVariableShape.NAMED)).toEqual(["new Text:gPanel", "new PlayerText:pTitle[MAX_PLAYERS]", "new Text:gIcon", "new PlayerText:pCar[MAX_PLAYERS]"]);
      expect(declared(EVariableShape.ARRAY)).toEqual(["new Text:GlobalTextDraws[2]", "new PlayerText:PlayerTextDraws[MAX_PLAYERS][2]", "new Text:GlobalTextDraws[2]", "new PlayerText:PlayerTextDraws[MAX_PLAYERS][2]"]);
    });

    it("should write the same code again from what it read back, in every shape and style", () => {
      for (const shape of shapes) {
        for (const style of styles) {
          const options = { ...shape, ...style, variables: EVariableShape.ARRAY };
          const { code } = exportPawn(design, options);

          expect(write(importPawn(code), options).code).toBe(code);
        }
      }
    });

    it("should lose a float only in the styles that are known to, and say which", () => {
      const read = (floatStyle: "shortest" | "classic" | "fixed", decimals: number = 3): Array<number> => importPawn(exportPawn(design, { floatStyle, decimals }).code).textdraws.flatMap(({ textdraw }) => [textdraw.position.x, textdraw.position.y, textdraw.letterSize.x]);
      const exact = design.flatMap(textdraw => [textdraw.position.x, textdraw.position.y, textdraw.letterSize.x]);

      expect(read(EFloatStyle.SHORTEST)).toEqual(exact);
      expect(read(EFloatStyle.FIXED, 9)).toEqual(exact);
      expect(read(EFloatStyle.CLASSIC)).not.toEqual(exact);
      expect(read(EFloatStyle.CLASSIC).map((value, index) => Math.abs(value - (exact[index] ?? 0)) < 1e-6)).not.toContain(false);
    });
  });

  describe("under the names of a script", () => {
    /**
     * @description
     * A script made up at random, with what its TextDraws are and what it calls them
     */
    interface IMadeUp {

      /**
       * @description
       * The code
       */
      readonly source: string;

      /**
       * @description
       * Its handles, in the order it creates what is kept in them
       */
      readonly handles: ReadonlyArray<string>;
    }

    /**
     * @description
     * Make numbers that look random and are the same every time
     *
     * @param seed - What the numbers come from
     * @returns What gives the next whole number, from 0 up to a limit it does not reach
     */
    const createRandom = (seed: number): (limit: number) => number => {
      let state = seed;

      return (limit) => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

        return (state >>> 8) % limit;
      };
    };

    /**
     * @description
     * Make a TextDraw up
     *
     * @param next - What gives the numbers
     * @param id - Its id
     * @param scope - Its scope
     * @returns The TextDraw
     */
    const makeUp = (next: (limit: number) => number, id: string, scope: ITextDraw["scope"]): ITextDraw => createTextDraw({
      id,
      name: `n${id.replaceAll(/\W/g, "_")}`,
      scope,
      text: ["Hello", "~y~", "ld_beat:chit", "a \\ \"b\"", "ñ"][next(5)],
      position: { x: next(6400) / 10, y: next(4480) / 10 },
      letterSize: { x: next(100) / 100, y: next(300) / 100 },
      color: next(0x7FFFFFFF),
      font: Object.values(EFont)[next(6)],
      useBox: next(2) === 0,
      outline: next(4),
    });

    /**
     * @description
     * Make a script up, whose TextDraws are in plain variables and in arrays of every shape, by number, by a name and by a member of an enum,
     * each written out with a setter for every property
     *
     * @param next - What gives the numbers
     * @returns The script
     */
    const makeScript = (next: (limit: number) => number): IMadeUp => {
      const player = ["playerid", "id", "forplayerid"][next(3)] ?? "";
      const [open, close] = next(3) === 0 ? [" [ ", " ]"] : ["[", "]"];
      const at = (...indexes: Array<number | string>): string => indexes.map(index => `${open}${index}${close}`).join("");
      const range = (length: number): Array<number> => Array.from({ length }, (_, index) => index);
      const [size, rows] = [2 + next(5), 1 + next(3)];
      const shapes: ReadonlyArray<readonly [scope: ITextDraw["scope"], declaration: string, handles: ReadonlyArray<string>]> = [
        [EScope.GLOBAL, "new Text:gLogo, Text:gBox;", ["gLogo", "gBox"]],
        [EScope.PLAYER, "static stock PlayerText:pName[MAX_PLAYERS] = {PlayerText:INVALID_TEXT_DRAW, ...};", [`pName${at(player)}`]],
        [EScope.GLOBAL, `#define HUD_SIZE (${size} + 1)\nnew Text:hud[HUD_SIZE];`, range(size).filter(index => index === 0 || next(3) > 0).map(index => `hud${at(index)}`)],
        [EScope.PLAYER, `new PlayerText:card[MAX_PLAYERS][${size}];`, range(size).map(index => `card${at(player, index)}`)],
        [EScope.PLAYER, `new\n\tPlayerText:tip[${size}][MAX_PLAYERS];`, range(size - 1).map(index => `tip${at(index, player)}`)],
        [EScope.GLOBAL, `new Text:grid[${rows}][4] =\n{\n${range(rows).map(() => "{ Text:-1, ... }").join(",\n")}\n};`, range(rows).flatMap(row => range(3).map(index => `grid${at(row, index)}`))],
        [EScope.PLAYER, "enum E_INFO\n{\n\tpMoney,\n\tPlayerText:pClock,\n\tPlayerText:pTexts[3]\n}\nnew Info[MAX_PLAYERS][E_INFO];", [`Info${at(player, "pClock")}`, `Info${at(player, "pTexts", 1)}`]],
        [EScope.GLOBAL, "", ["gLost", `gRow${at(2)}`]],
      ];
      const used = shapes.filter(() => next(3) > 0);
      const all = used.flatMap(([scope, , handles]) => handles.map(handle => [scope, handle] as const));

      return {
        source: [
          ...used.map(([, declaration]) => declaration),
          `public OnGameModeInit(${player})`,
          "{",
          ...all.map(([scope, handle], index) => exportPawn([{ ...makeUp(next, `s${index}`, scope), name: "ITS_NAME" }], { declarations: false, setters: ESetterPolicy.ALL }).code.replaceAll(scope === EScope.PLAYER ? "ITS_NAME[playerid]" : "ITS_NAME", handle).replaceAll("(playerid,", `(${player},`)),
          "}",
        ].join("\n"),
        handles: all.map(([, handle]) => handle),
      };
    };

    /**
     * @description
     * Change a design at random, the way a user does: some of it goes, some of it is copied, some of it changes its kind,
     * new TextDraws come in between, and all of them get other names
     *
     * @param next - What gives the numbers
     * @param imported - What was read of the script
     * @returns The TextDraws and what the script keeps them in
     */
    const edit = (next: (limit: number) => number, imported: IPawnImport): { design: Array<ITextDraw>; homes: Record<string, IPawnHome> } => {
      const homes: Record<string, IPawnHome> = Object.fromEntries(imported.textdraws.map(({ home, textdraw }) => [textdraw.id, home]));
      const design = imported.textdraws.flatMap(({ home, textdraw }): Array<ITextDraw> => {
        const { id, scope } = textdraw;
        const other = scope === EScope.PLAYER ? EScope.GLOBAL : EScope.PLAYER;

        switch (next(12)) {
          case 0:
            return [];

          case 1:
            homes[`copy-${id}`] = { ...home, isCopy: true };

            return [textdraw, { ...textdraw, id: `copy-${id}`, name: textdraw.name }];

          case 2:
            return [{ ...textdraw, scope: other }];

          case 3:
            return [makeUp(next, `new-${id}`, scope), textdraw];

          case 4:
            return [{ ...textdraw, name: "gLogo" }, makeUp(next, `new-${id}`, other)];

          default:
            return [textdraw];
        }
      });

      return { design, homes };
    };

    const SEEDS = Array.from({ length: 150 }, (_, index) => 7919 * (index + 1));

    it("should write every TextDraw of a script back in what the script has for it, declared as it is there", () => {
      for (const seed of SEEDS) {
        const { handles, source } = makeScript(createRandom(seed));
        const imported = importPawn(source);
        const textdraws = imported.textdraws.map(({ textdraw }) => textdraw);
        const { code, issues, names } = exportPawn(textdraws, { variables: EVariableShape.SCRIPT, homes: Object.fromEntries(imported.textdraws.map(({ home, textdraw }) => [textdraw.id, home])), setters: ESetterPolicy.ALL });
        const again = importPawn(code);

        expect(imported.issues).toEqual([]);
        expect(imported.textdraws.map(({ handle }) => handle.text)).toEqual(handles);
        expect(again.textdraws.map(({ handle }) => handle.text)).toEqual(handles);
        expect(again.textdraws.map(({ textdraw }) => textdraw)).toEqual(textdraws);
        expect(issues.every(issue => issue.code === EPawnIssueCode.UNDECLARED_VARIABLE)).toBe(true);
        expect(names.filter(name => !["INVALID_TEXT_DRAW", "HUD_SIZE", "E_INFO", "pClock", "pTexts", "id", "forplayerid"].includes(name))).toEqual([]);

        for (const { declaration, home } of imported.textdraws) {
          expect(declaration === null || code.includes(`${home.declaration};\n`)).toBe(true);
        }
      }
    });

    it("should write a design that was changed since as code that makes the same design, each in a place of its own that is declared", () => {
      for (const seed of SEEDS) {
        const next = createRandom(seed);
        const { source } = makeScript(next);
        const imported = importPawn(source);
        const { design, homes } = edit(next, imported);
        const functions = next(2) === 0;
        const target = Object.values(EPawnTarget)[next(2)];
        const { code, issues } = exportPawn(design, { variables: EVariableShape.SCRIPT, homes, functions, target, setters: ESetterPolicy.ALL });
        // The code is read where it is put back: under the constants and the enum of the script.
        const again = importPawn(`#define HUD_SIZE 99\nenum E_INFO { pMoney, PlayerText:pClock, PlayerText:pTexts[3] }\n${code}`);
        const expected = functions ? [...design.filter(({ scope }) => scope === EScope.GLOBAL), ...design.filter(({ scope }) => scope === EScope.PLAYER)] : design;
        const handles = again.textdraws.map(({ handle }) => handle.text.replaceAll(" ", ""));
        const told = new Set(issues.map(issue => issue.textdrawId));

        expect(again.issues).toEqual([]);
        expect(again.unattributed).toEqual([]);
        expect(again.textdraws.map(({ textdraw }) => ({ ...textdraw, id: "", name: "" }))).toEqual(expected.map(textdraw => ({ ...textdraw, id: "", name: "" })));
        expect(new Set(handles).size).toBe(handles.length);

        again.textdraws.forEach(({ declaration, handle, home }, index) => {
          const { id } = expected[index] ?? { id: "" };
          const known = homes[id]?.handle.replaceAll(" ", "").replaceAll(/\b(?:id|forplayerid)\b/g, "playerid");

          expect(declaration).not.toBeNull();
          expect(home.array === null || home.array.place < home.array.size).toBe(true);
          expect(told.has(id) || handle.text.replaceAll(" ", "").replaceAll(/\b(?:id|forplayerid)\b/g, "playerid") === known).toBe(true);
        });
      }
    });
  });
});
