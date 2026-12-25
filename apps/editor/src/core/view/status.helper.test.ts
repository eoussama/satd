import { EFontDictionaryKind } from "@satd/assets";
import { describe, expect, it } from "vitest";

import { TEST_REPORT } from "../../test/report.ts";
import { EOutlineReason } from "../enums/outline-reason.enum.ts";
import { describeView } from "./status.helper.ts";



describe("what the status bar says of the view", () => {
  it("should say that the outline view shows, and why when the user did not choose it", () => {
    expect(describeView(EOutlineReason.CHOSEN, TEST_REPORT)).toBe("Outline");
    expect(describeView(EOutlineReason.NO_GAME, null)).toBe("Outline · no game files");
    expect(describeView(EOutlineReason.NO_WEBGL, TEST_REPORT)).toBe("Outline · no WebGL2");
    expect(describeView(EOutlineReason.NOT_PAINTED, TEST_REPORT)).toBe("Outline · graphics lost");
  });

  it("should say whether the game view draws with the stock fonts or with modified ones", () => {
    expect(describeView(null, { ...TEST_REPORT, isStock: true, sheets: EFontDictionaryKind.STOCK })).toBe("Game · stock fonts");
    expect(describeView(null, TEST_REPORT)).toBe("Game · modified fonts");
    expect(describeView(null, { ...TEST_REPORT, isStock: true })).toBe("Game · modified fonts");
  });

  it("should say that text is laid out with stand-in widths when the game gave none", () => {
    expect(describeView(null, { ...TEST_REPORT, data: null })).toBe("Game · stand-in widths");
  });

  it("should say that it has no sheets to cut the letters from, or no fonts at all, when the game gave none it can use", () => {
    expect(describeView(null, { ...TEST_REPORT, sheets: null })).toBe("Game · no font sheets");
    expect(describeView(null, { ...TEST_REPORT, sheets: EFontDictionaryKind.NOT_FONTS })).toBe("Game · no font sheets");
    expect(describeView(null, { ...TEST_REPORT, data: null, sheets: null })).toBe("Game · no fonts");
  });

  it("should say that the game view shows when nothing more is known", () => {
    expect(describeView(null, null)).toBe("Game");
  });
});
