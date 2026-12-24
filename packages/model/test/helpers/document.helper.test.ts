import { describe, expect, it } from "vitest";

import { EScope } from "../../src/enums/scope.enum.ts";
import { createDocument } from "../../src/helpers/document.helper.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";



describe("createDocument", () => {
  it("should create an empty document in the current version of the format", () => {
    expect(createDocument({ name: "Speedometer" })).toEqual({ version: 1, name: "Speedometer", textdraws: [] });
  });

  it("should keep its TextDraws in the order they are given", () => {
    const first = createTextDraw({ id: "a", name: "gFirst" });
    const second = createTextDraw({ id: "b", name: "gSecond", scope: EScope.PLAYER });
    const document = createDocument({ name: "Speedometer", textdraws: [first, second] });

    expect(document.textdraws).toEqual([first, second]);
  });

  it("should keep its own list of TextDraws", () => {
    const textdraws = [createTextDraw({ id: "a", name: "gFirst" })];
    const document = createDocument({ name: "Speedometer", textdraws });

    textdraws.push(createTextDraw({ id: "b", name: "gSecond" }));

    expect(document.textdraws).toHaveLength(1);
  });
});
