import type { ITextDraw } from "@satd/model";

import { createTextDraw, EAlignment, EFont, ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EClickIssue } from "../enums/click-issue.enum.ts";
import { findClickIssues } from "./click.helper.ts";



/**
 * @description
 * Check if something is said of where a TextDraw is clicked
 *
 * @param init - What the TextDraw has, beside that it is selectable
 * @returns True if it is, false otherwise
 */
function isTold(init: Partial<ITextDraw> = {}): boolean {
  return findClickIssues([createTextDraw({ id: "a", name: "a", text: "Log in", selectable: true, ...init })]).length > 0;
}

describe("what is said of where a TextDraw is clicked", () => {
  it("should be a warning where the text size of a selectable text was never set", () => {
    expect(findClickIssues([createTextDraw({ id: "a", name: "a", text: "Log in", selectable: true })])).toEqual([{
      code: EClickIssue.BOUNDLESS,
      severity: ESeverity.WARNING,
      textdrawId: "a",
      message: "Set its right edge and click height under Place. Until then a click far beside it counts as one on it.",
    }]);
  });

  it("should name what is to be set as the properties do, which goes by the side the text is aligned to", () => {
    const said = (init: Partial<ITextDraw>): string | undefined => findClickIssues([createTextDraw({ id: "a", name: "a", text: "Log in", selectable: true, ...init })])[0]?.message;

    expect(said({ textSize: { x: 200, y: 1280 } })).toBe("Set its click height under Place. Until then a click far beside it counts as one on it.");
    expect(said({ alignment: EAlignment.CENTER, textSize: { x: 12, y: 1280 } })).toBe("Set its width under Place. Until then a click far beside it counts as one on it.");
  });

  it("should be one too where only one number of it was set, however the text is aligned", () => {
    for (const alignment of Object.values(EAlignment)) {
      expect(isTold({ alignment, textSize: { x: 200, y: 1280 } })).toBe(true);
      expect(isTold({ alignment, textSize: { x: 1280, y: 12 } })).toBe(true);
    }
  });

  it("should be nothing once both are set, and for a text that is not selectable", () => {
    expect(isTold({ textSize: { x: 200, y: 12 } })).toBe(false);
    expect(isTold({ selectable: false })).toBe(false);
  });

  it("should be nothing for a sprite and a model preview, which show how large they are", () => {
    expect(isTold({ font: EFont.SPRITE, text: "LD_SPAC:white" })).toBe(false);
    expect(isTold({ font: EFont.PREVIEW })).toBe(false);
  });
});
