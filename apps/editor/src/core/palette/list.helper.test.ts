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

  it("should have one that is typed in stand as the browser has it, for as long as nothing else became of it there", () => {
    const stand = (shared: number, typed: number): string | undefined => listPalettes({ palettes: [regild(1)] }, [regild(shared)], new Map([["shop", regild(typed)]]))[0]?.standing;

    expect([stand(2, 2), stand(3, 2), stand(1, 2)]).toEqual(["shared", "other", "shared"]);
    expect(listPalettes({ palettes: [regild(1)] }, [], new Map([["shop", regild(2)]]))[0]?.standing).toBe("alone");
  });
});
