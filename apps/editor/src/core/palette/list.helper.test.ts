import { createDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { makePalette, regild, SHOP } from "../../test/palettes.ts";
import { listPalettes } from "./list.helper.ts";



describe("the palettes there are for a project", () => {
  it("should be its own as it has them, then the others of the browser, each with how it stands to those", () => {
    const [alone, night, police] = [makePalette("alone", {}), makePalette("night", { a: 1 }), makePalette("police", {})];
    const listed = listPalettes(createDocument({ name: "", palettes: [alone, regild(1), night] }), [police, SHOP, night]);

    expect(listed.map(({ isUsed, palette, standing }) => [palette, standing, isUsed])).toEqual([[alone, "alone", true], [regild(1), "other", true], [night, "shared", true], [police, "shared", false]]);
  });
});
