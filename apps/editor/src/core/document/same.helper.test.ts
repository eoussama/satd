import { createDocument, createTextDraw } from "@satd/model";
import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { carryGuides, withGuides } from "../guide/keep.helper.ts";
import { isSameDocument } from "./same.helper.ts";



const DOCUMENT = createDocument({ name: "Shop", textdraws: [createTextDraw({ id: "a", name: "a" })] });

describe("two documents", () => {
  it("should hold the same where nothing in the one is other", () => {
    const other = { ...DOCUMENT };

    carryGuides(DOCUMENT, other);

    expect(isSameDocument(DOCUMENT, DOCUMENT)).toBe(true);
    expect(isSameDocument(DOCUMENT, other)).toBe(true);
  });

  it("should not where anything is, a guide among it", () => {
    for (const other of [{ ...DOCUMENT, name: "Bank" }, { ...DOCUMENT, textdraws: [] }, { ...DOCUMENT, groups: [] }, { ...DOCUMENT, palettes: [] }, withGuides(DOCUMENT, [{ id: "g", axis: EAxis.X, position: 4 }]), createDocument({ name: "" })]) {
      expect(isSameDocument(DOCUMENT, other)).toBe(false);
    }
  });
});
