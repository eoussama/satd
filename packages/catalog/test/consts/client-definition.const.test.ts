import { EModelKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { CLIENT_DEFINITIONS } from "../../src/consts/client-definition.const.ts";
import { SKINS } from "../../src/consts/skin.const.ts";



describe("the definitions of the client", () => {
  it("should declare the 23 skins SA-MP adds, the ten the game keeps for its missions, and the twelve of 0.3.7", () => {
    const ids = CLIENT_DEFINITIONS.filter(definition => definition.kind === EModelKind.SKIN).map(definition => definition.id);

    expect(ids).toEqual([1, 2, 3, 4, 5, 6, 8, 42, 65, 86, 119, 149, 208, 265, 266, 267, 268, 269, 270, 271, 272, 273, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305, 306, 307, 308, 309, 310, 311]);
  });

  it("should give each skin the model the list of skins has for it", () => {
    for (const definition of CLIENT_DEFINITIONS) {
      if (definition.kind === EModelKind.SKIN) {
        expect(definition.modelName.toLowerCase()).toBe(SKINS.find(skin => skin.id === definition.id)?.modelName);
      }
    }
  });

  it("should give a skin its dictionary and its animation group", () => {
    expect(CLIENT_DEFINITIONS.find(definition => definition.id === 300)).toEqual({ kind: EModelKind.SKIN, id: 300, modelName: "lapdna", dictionaryName: "lapd1", animationGroup: "swat" });
    expect(CLIENT_DEFINITIONS.find(definition => definition.id === 5)).toMatchObject({ animationGroup: "fatman" });
  });

  it("should declare the four objects SA-MP made anew", () => {
    expect(CLIENT_DEFINITIONS.filter(definition => definition.kind === EModelKind.OBJECT)).toEqual([
      { kind: EModelKind.OBJECT, id: 3781, modelName: "LSOffice1Floors", dictionaryName: "LSOffice1Floors", drawDistance: 120, flags: 130 },
      { kind: EModelKind.OBJECT, id: 4587, modelName: "LSOffice1", dictionaryName: "LSOffice1", drawDistance: 200, flags: 0 },
      { kind: EModelKind.OBJECT, id: 4605, modelName: "LSOffice1Glass", dictionaryName: "LSOffice1", drawDistance: 150, flags: 4 },
      { kind: EModelKind.OBJECT, id: 6391, modelName: "LSBeachSide", dictionaryName: "LSBeachSide", drawDistance: 130, flags: 2097156 },
    ]);
  });
});
