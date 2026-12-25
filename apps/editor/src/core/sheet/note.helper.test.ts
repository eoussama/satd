import type { ISheetWritten } from "../types/sheet.type.ts";

import { ESheetProperty } from "@satd/dsl";
import { describe, expect, it } from "vitest";

import { describeWritten, REPRINTED_NOTE } from "./note.helper.ts";
import { readSheet } from "./reading.helper.ts";



const WRITTEN: ISheetWritten = { reading: readSheet(""), changes: [], typed: null, detached: [], reprinted: false };

describe("what is said of a change that was written into the text", () => {
  it("should be nothing when only what was changed was written", () => {
    expect(describeWritten(WRITTEN, true)).toBeNull();
  });

  it("should tell what no longer follows a name", () => {
    const color = { name: "title", property: ESheetProperty.COLOR };

    expect(describeWritten({ ...WRITTEN, detached: [color] }, true)).toBe("The color of title is a value of its own now, where it was a name or a sum.");
    expect(describeWritten({ ...WRITTEN, detached: [color, color] }, true)).toBe("2 values that were names or sums are values of their own now.");
  });

  it("should tell that all of a text of the user's was written anew, and nothing when it was printed anyway", () => {
    expect(describeWritten({ ...WRITTEN, reprinted: true }, true)).toBe(REPRINTED_NOTE);
    expect(describeWritten({ ...WRITTEN, reprinted: true }, false)).toBeNull();
  });
});
