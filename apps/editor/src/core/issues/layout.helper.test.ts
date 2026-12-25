import { createTextDraw, EFont, EIssueCode, ESeverity, MAX_TEXTURES } from "@satd/model";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { findLayoutIssues } from "./layout.helper.ts";



/**
 * @description
 * Make a number of sprites, each with an id that says which it is
 *
 * @param count - How many to make
 * @returns The sprites
 */
function sprites(count: number): ReturnType<typeof createTextDraw>[] {
  return Array.from({ length: count }, (_, index) => createTextDraw({ id: `s${index}`, name: `s${index}`, font: EFont.SPRITE, text: "hud:radardisc" }));
}

describe("what the layout knows to be wrong", () => {
  it("should be nothing while every picture that is shown has a texture slot", () => {
    const textdraws = sprites(MAX_TEXTURES);

    expect(findLayoutIssues(layOut(textdraws), textdraws.map(textdraw => textdraw.id))).toEqual([]);
  });

  it("should tell which pictures the game has no slot left for, and that it draws each as text", () => {
    const textdraws = sprites(MAX_TEXTURES + 2);
    const layout = layOut(textdraws);
    const issues = findLayoutIssues(layout, textdraws.map(textdraw => textdraw.id));

    expect(issues).toHaveLength(2);
    expect(issues.map(issue => issue.textdrawId).toSorted()).toEqual([...layout.slotless].toSorted());
    expect(issues[0]).toMatchObject({ code: EIssueCode.TOO_MANY_TEXTURES, severity: ESeverity.WARNING });
    expect(issues[0]?.message).toBe("The game holds 200 textures at once and has no slot left for this one while the others are shown, so it draws it as text.");
  });

  it("should tell them in the order of the document", () => {
    const textdraws = sprites(MAX_TEXTURES + 3);
    const ids = textdraws.map(textdraw => textdraw.id);
    const told = findLayoutIssues(layOut(textdraws), ids).map(issue => ids.indexOf(issue.textdrawId ?? ""));

    expect(told).toEqual(told.toSorted((first, second) => first - second));
  });

  it("should leave out a picture that is hidden, which takes no slot", () => {
    const textdraws = sprites(MAX_TEXTURES + 1);
    const layout = layOut(textdraws, { hidden: new Set(["s0"]) });

    expect(findLayoutIssues(layout, textdraws.map(textdraw => textdraw.id))).toEqual([]);
  });
});
