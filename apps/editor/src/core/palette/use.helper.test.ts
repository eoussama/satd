import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { follow, GILDED, openPainted, SHOP } from "../../test/palettes.ts";
import { leaveFor } from "../../test/tabs.ts";
import { describeUse } from "./use.helper.ts";



/**
 * @description
 * Tell how often a color of the palette of the tests is used
 *
 * @param color - The color
 * @returns How often
 */
const use = (color: string): string => describeUse(useDocumentStore.getState().history.present.state, follow(color));

describe("how often a color of a palette is used", () => {
  it("should be counted by colors and not by TextDraws, with any alpha", () => {
    openPainted([
      { id: "Title", ...GILDED },
      { id: "Buy", useBox: true, boxColor: 0xF2C14EFF, color: 0x10141F80, named: { boxColor: follow("gold"), color: follow("ink", 0x80) } },
    ]);

    expect(["gold", "ink", "mint"].map(use)).toEqual(["Used 2 times here", "Used once here", "Not used here"]);
  });

  it("should tell of the other projects that are open where any of them uses it", () => {
    openPainted([{ id: "Title", ...GILDED }]);
    leaveFor(createDocument({ name: "Bank", textdraws: ["A", "B"].map(name => createTextDraw({ id: name, name, color: 0x10141FFF, named: { color: follow("ink") } })), palettes: [SHOP] }));

    expect(["gold", "ink"].map(use)).toEqual(["Not used here, 1 in other tabs", "Used 2 times here"]);
  });
});
