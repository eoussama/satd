import type { IPawnSettings, IReadTextDraw } from "../types/export.type.ts";
import type { IProject } from "../types/project.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { createProject } from "../project/project.helper.ts";
import { takeForeign } from "./trust.helper.ts";



const CALLING: IReadTextDraw = { setters: [], arguments: { text: { source: "GetTitle(playerid)", value: "Shop" } } };
const HOME = { handle: "gTitle", player: null, setter: null, players: [], declaration: "new Text:gTitle", turn: 0, isCopy: false, array: null };

/**
 * @description
 * Make a project with what it remembers of a script
 *
 * @param read - What it remembers
 * @param keepsArguments - Whether an export writes what was computed
 * @returns The project
 */
function make(read: Readonly<Record<string, IReadTextDraw>>, keepsArguments: boolean = true): IProject {
  return createProject(createDocument({ name: "Shop", textdraws: ["a", "b", "c"].map(id => createTextDraw({ id, name: id, text: "Shop" })) }), {
    export: { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, keepsArguments }, read },
  });
}

describe("what a project from a file has of its script", () => {
  it("should be left alone where it calls nothing", () => {
    for (const project of [createProject(createDocument({ name: "Shop" })), make({}), make({ a: { setters: [], arguments: { "position.x": { source: "HUD_X + 4.0", value: 4 } }, home: HOME } })]) {
      expect(takeForeign(project)).toEqual([project, []]);
    }
  });

  it("should be written as plain values until the user says otherwise, and be there then", () => {
    const [project, acts] = takeForeign(make({ a: CALLING }));

    expect(acts).toEqual(["GetTitle"]);
    expect(project.editor.export?.pawn.keepsArguments).toBe(false);
    expect(project.editor.export?.read).toEqual({ a: CALLING });
  });

  it("should be trusted as far as the project of this browser writes it already", () => {
    const file = make({ a: CALLING });

    expect(takeForeign(file, make({ a: CALLING }))).toEqual([file, []]);
    expect(takeForeign(file, make({ a: CALLING }, false))[1]).toEqual(["GetTitle"]);
    expect(takeForeign(make({ a: { ...CALLING, arguments: { text: { source: "Kick(0)", value: "Shop" } } } }), make({ a: CALLING }))[1]).toEqual(["Kick"]);
  });

  it("should have a variable of its own for a TextDraw only a function finds, and keep the names of the others", () => {
    const [project, acts] = takeForeign(make({
      a: { setters: ["font"], arguments: {}, home: { ...HOME, handle: "gTitle[GetSlot(playerid)]" } },
      b: { setters: [], arguments: {}, home: { ...HOME, declaration: "new Text:gTitle = Text:Kick(0)" } },
      c: { setters: [], arguments: {}, home: HOME },
    }));

    expect(acts).toEqual([]);
    expect(project.editor.export?.pawn.keepsArguments).toBe(true);
    expect(project.editor.export?.read).toEqual({ a: { setters: ["font"], arguments: {} }, b: { setters: [], arguments: {}, home: { ...HOME, declaration: null } }, c: { setters: [], arguments: {}, home: HOME } });
  });

  it("should be taken for what a script had only where it can be nothing else, and written anew", () => {
    const evil = "SendRconCommand(\"password x\")";
    const named = { palette: "p", color: "c" };
    const [project, acts] = takeForeign(make({
      a: {
        setters: [],
        arguments: { "text": { source: `"Shop"); ${evil}; print(""`, value: "Shop" }, "position.x": { source: "HUD_X //\n + 4.0", value: 0 }, "position.y": { source: `1.0 //\r/*\n + ${evil} /**/ + 0.0`, value: 0 } },
        colors: { COLOR_GOLD: named, [`COLOR_INK 1\npublic OnEvil() { ${evil}; }`]: named },
        home: { ...HOME, declaration: `new Text:gTitle; public OnEvil() { ${evil}; } new b` },
      },
      b: { setters: [], arguments: {}, home: { ...HOME, handle: `gTitle; ${evil}` } },
      c: { setters: [], arguments: {}, home: { ...HOME, player: `playerid); ${evil}; (0` } },
    }));

    expect(acts).toEqual([]);
    expect(JSON.stringify(project)).not.toContain("SendRconCommand");
    expect(project.editor.export?.read).toEqual({
      a: { setters: [], arguments: { "position.x": { source: "HUD_X + 4.0", value: 0 }, "position.y": { source: "1.0 + 0.0", value: 0 } }, colors: { COLOR_GOLD: named }, home: { ...HOME, declaration: null } },
      b: { setters: [], arguments: {} },
      c: { setters: [], arguments: {} },
    });
  });

  it("should trust nothing as what a TextDraw is kept in that is only held back as what was computed, however often it is opened", () => {
    const evil = "SendRconCommand(\"loadfs x\")";
    const file = make({ a: { setters: [], arguments: { "position.x": { source: evil, value: 10 } }, home: { ...HOME, handle: "gTitle[playerid]", player: evil, players: [0], declaration: "new PlayerText:gTitle[MAX_PLAYERS]" } } }, false);
    const [first, acts] = takeForeign(file);

    expect(acts).toEqual(["SendRconCommand"]);
    expect(first.editor.export?.read.a?.home).toBeUndefined();
    expect(takeForeign(file, first)[0]).toEqual(first);
  });

  it("should give no variable a TextDraw that the code does not declare as well", () => {
    const own = { ...HOME, handle: "PlayerInfo[playerid][pAdmin]", player: "playerid", players: [0] };
    const file = make({
      a: { setters: [], arguments: {}, home: { ...own, declaration: "new PlayerText:gTitle[MAX_PLAYERS]" } },
      b: { setters: [], arguments: {}, home: { ...own, declaration: null } },
      c: { setters: [], arguments: {}, home: { ...HOME, handle: "gMaintenance", declaration: null } },
    });
    const given = { ...file, editor: { ...file.editor, export: { ...file.editor.export!, pawn: { ...file.editor.export!.pawn, declarations: false } } } };
    const [first] = takeForeign(given);

    expect(first.editor.export?.pawn.declarations).toBe(true);
    expect(first.editor.export?.read).toEqual({ a: { setters: [], arguments: {} }, b: { setters: [], arguments: {} }, c: { setters: [], arguments: {}, home: { ...HOME, handle: "gMaintenance", declaration: null } } });
    expect(takeForeign(given, first)[0]).toEqual(first);
    // Whoever takes the declarations out of their own code has the file go by that.
    expect(takeForeign(given, { ...first, editor: { ...first.editor, export: { ...first.editor.export!, pawn: { ...first.editor.export!.pawn, declarations: false } } } })[0].editor.export?.pawn.declarations).toBe(false);
  });

  it("should be declared where nothing is known of a script as well, by whatever name its variables have", () => {
    const undeclared = (project: IProject): IProject => ({ ...project, editor: { ...project.editor, export: { ...DEFAULT_EXPORT_SETTINGS, ...project.editor.export, pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, declarations: false } } } });
    const isDeclared = (project: IProject, known: IProject | null = null): boolean | undefined => takeForeign(project, known)[0].editor.export?.pawn.declarations;
    const file = undeclared(make({}));
    const renamed = { ...file, document: { ...file.document, textdraws: file.document.textdraws.map(textdraw => ({ ...textdraw, name: `${textdraw.name}Admin` })) } };
    const moved = { ...file, document: { ...file.document, textdraws: file.document.textdraws.map(textdraw => ({ ...textdraw, position: { x: 4, y: 4 } })) } };

    expect(isDeclared(file)).toBe(true);
    expect(isDeclared(file, make({}))).toBe(true);
    expect([file, moved, renamed].map(project => isDeclared(project, file))).toEqual([false, false, true]);
  });

  it("should be declared where a name is free by now that something else in the code had before", () => {
    const write = (source: string | null, init: Partial<IPawnSettings> = {}): IProject => {
      const project = make({ b: { setters: [], arguments: source === null ? {} : { text: { source, value: "Shop" } } } });

      return { ...project, editor: { ...project.editor, export: { ...project.editor.export!, pawn: { ...project.editor.export!.pawn, declarations: false, ...init } } } };
    };
    const isDeclared = (project: IProject, known: IProject): boolean | undefined => takeForeign(project, known)[0].editor.export?.pawn.declarations;

    expect(isDeclared(write("a"), write("a"))).toBe(false);
    expect(isDeclared(write(null), write("a"))).toBe(true);
    expect(isDeclared(write("a", { functions: true, functionName: "a" }), write("a", { functions: true, functionName: "b" }))).toBe(true);
  });

  it("should keep together in a variable nobody declares only what can be declared with it", () => {
    const keep = (handle: string, players: ReadonlyArray<number>): IReadTextDraw => ({ setters: [], arguments: {}, home: { ...HOME, handle, players, declaration: null } });
    const taken = (...given: ReadonlyArray<IReadTextDraw>): Array<string | undefined> => Object.values(takeForeign(make(Object.fromEntries(given.map((textdraw, index) => ["abc"[index] ?? "", textdraw]))))[0].editor.export?.read ?? {}).map(({ home }) => home?.handle);

    expect(taken(keep("hud[3]", []), keep("hud[1]", []), keep("hud[playerid]", [0]))).toEqual(["hud[3]", "hud[1]", undefined]);
    expect(taken(keep("hud[playerid][3]", [0]), keep("hud[2]", []), keep("bar[000003]", []))).toEqual(["hud[playerid][3]", undefined, undefined]);
  });

  it("should be as it stands where the project of this browser has the very same", () => {
    const own = { a: { setters: [], arguments: { "position.x": { source: "HUD_X  +  '/'", value: 4 } }, home: { ...HOME, handle: "gTitle[GetSlot(playerid)]" } } };

    for (const keepsArguments of [true, false]) {
      expect(takeForeign(make(own, keepsArguments), make(own, keepsArguments))).toEqual([make(own, keepsArguments), []]);
    }
  });
});
