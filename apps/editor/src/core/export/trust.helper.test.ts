import type { IReadTextDraw } from "../types/export.type.ts";
import type { IProject } from "../types/project.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { createProject } from "../project/project.helper.ts";
import { holdActs } from "./trust.helper.ts";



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
      expect(holdActs(project)[0]).toBe(project);
      expect(holdActs(project)[1]).toEqual([]);
    }
  });

  it("should be written as plain values until the user says otherwise, and be there then", () => {
    const [project, acts] = holdActs(make({ a: CALLING }));

    expect(acts).toEqual(["GetTitle"]);
    expect(project.editor.export?.pawn.keepsArguments).toBe(false);
    expect(project.editor.export?.read).toEqual({ a: CALLING });
  });

  it("should be trusted as far as the project of this browser writes it already", () => {
    const file = make({ a: CALLING });

    expect(holdActs(file, make({ a: CALLING }))[0]).toBe(file);
    expect(holdActs(file, make({ a: CALLING }, false))[1]).toEqual(["GetTitle"]);
    expect(holdActs(make({ a: { ...CALLING, arguments: { text: { source: "Kick(0)", value: "Shop" } } } }), make({ a: CALLING }))[1]).toEqual(["Kick"]);
  });

  it("should have a variable of its own for a TextDraw only a function finds, and keep the names of the others", () => {
    const [project, acts] = holdActs(make({
      a: { setters: ["font"], arguments: {}, home: { ...HOME, handle: "gTitle[GetSlot(playerid)]" } },
      b: { setters: [], arguments: {}, home: { ...HOME, declaration: "new Text:gTitle = Text:Kick(0)" } },
      c: { setters: [], arguments: {}, home: HOME },
    }));

    expect(acts).toEqual([]);
    expect(project.editor.export?.pawn.keepsArguments).toBe(true);
    expect(project.editor.export?.read).toEqual({ a: { setters: ["font"], arguments: {} }, b: { setters: [], arguments: {} }, c: { setters: [], arguments: {}, home: HOME } });
  });
});
