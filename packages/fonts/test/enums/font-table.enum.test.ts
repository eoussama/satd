import { describe, expect, it } from "vitest";

import { EFontTable } from "../../src/enums/font-table.enum.ts";



describe("the width tables", () => {
  it("should number the two tables as fonts.dat does", () => {
    expect(EFontTable).toEqual({ GOTHIC: 0, SUBTITLES: 1 });
  });
});
