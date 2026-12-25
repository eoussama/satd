import { createTextDraw, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { toDrawOrder } from "./order.helper.ts";



describe("the order the game draws TextDraws in", () => {
  it("should keep the order of the document within a scope", () => {
    const textdraws = ["a", "b", "c"].map(id => createTextDraw({ id, name: id }));

    expect(toDrawOrder(textdraws).map(textdraw => textdraw.id)).toEqual(["a", "b", "c"]);
  });

  it("should put a player's own TextDraws after the global ones, whichever were created first", () => {
    const textdraws = [
      createTextDraw({ id: "a", name: "a", scope: EScope.PLAYER }),
      createTextDraw({ id: "b", name: "b" }),
      createTextDraw({ id: "c", name: "c", scope: EScope.PLAYER }),
      createTextDraw({ id: "d", name: "d" }),
    ];

    expect(toDrawOrder(textdraws).map(textdraw => textdraw.id)).toEqual(["b", "d", "a", "c"]);
  });

  it("should give an empty list for no TextDraws", () => {
    expect(toDrawOrder([])).toEqual([]);
  });
});
