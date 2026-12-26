import type { IExportSettings, IReadArgument } from "../types/export.type.ts";

import { createDocument, createTextDraw, EFont, EIssueCode, validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { EScriptIssue } from "../enums/script-issue.enum.ts";
import { findScriptNotes, withoutComputedSprites } from "./script.helper.ts";



const ARROW = createTextDraw({ id: "arrow", name: "arrow", font: EFont.SPRITE, position: { x: 0, y: 40 } });
const LOGO = createTextDraw({ id: "logo", name: "logo", font: EFont.SPRITE });

/**
 * @description
 * Make the settings of a project the arrow was imported into
 *
 * @param read - What its script computes
 * @param keepsArguments - Whether an export writes that back
 * @returns The settings
 */
function toSettings(read: Record<string, IReadArgument>, keepsArguments = true): IExportSettings {
  return { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, keepsArguments }, read: { arrow: { setters: [], arguments: read } } };
}

const COMPUTED = { "text": { source: "IsNew()\n  ? \"a:b\" : \"c:d\"", value: "_" }, "position.x": { source: "baseX", value: 0 }, "position.y": { source: "baseY", value: 10 } };

describe("what a script computes of the TextDraws that were imported from it", () => {
  it("should be said in one note for each of them, under the names of the fields, as the script has it", () => {
    expect(findScriptNotes([LOGO, ARROW], toSettings(COMPUTED))).toEqual([
      { code: EScriptIssue.COMPUTED, severity: null, textdrawId: "arrow", message: "Computed by its script: position x (baseX), text (IsNew() ? \"a:b\" : \"c:d\"). An export writes that, until the value shown here is changed." },
    ]);
  });

  it("should not be said of what was changed since, nor when an export does not write it back", () => {
    expect(findScriptNotes([{ ...ARROW, text: "ld_beat:right", position: { x: 1, y: 40 } }], toSettings(COMPUTED))).toEqual([]);
    expect(findScriptNotes([ARROW], toSettings(COMPUTED, false))).toEqual([]);
    expect(findScriptNotes([ARROW, LOGO], DEFAULT_EXPORT_SETTINGS)).toEqual([]);
  });

  it("should keep a sprite whose texture the script names from being told that it names none, and no other", () => {
    const textdraws = [ARROW, LOGO];
    const issues = validateDocument(createDocument({ name: "HUD", textdraws }));
    const left = (settings: IExportSettings) => withoutComputedSprites(issues, textdraws, settings).map(({ code, textdrawId }) => [code, textdrawId]);

    expect(left(toSettings(COMPUTED))).toEqual([[EIssueCode.SPRITE_WITHOUT_COLON, "logo"]]);
    expect(left(toSettings(COMPUTED, false))).toEqual([[EIssueCode.SPRITE_WITHOUT_COLON, "arrow"], [EIssueCode.SPRITE_WITHOUT_COLON, "logo"]]);
    expect(left(toSettings({ "position.x": COMPUTED["position.x"] }))).toHaveLength(2);
    expect(withoutComputedSprites([], textdraws, toSettings(COMPUTED))).toEqual([]);
  });
});
