import { SPRITE_LIBRARIES } from "@satd/catalog";
import { describe, expect, it } from "vitest";
import { ICON_WORDS } from "../../src/consts/index.ts";
import { findColors, findModels, findPictures } from "../../src/core/find.helper.ts";



describe("findPictures", () => {
  it("should find a picture by what it shows, though its name does not say it", () => {
    expect(findPictures("heart")[0]?.value).toBe("hud:radar_girlfriend");
    expect(findPictures("energy").map(({ value }) => value)).toContain("LD_SHTR:ps2");
    expect(findPictures("arrow").map(({ value }) => value)).toEqual(expect.arrayContaining(["LD_BEAT:left", "LD_BEAT:right", "LD_BEAT:up", "LD_BEAT:down"]));
  });

  it("should find one by its name, and all of them where nothing is asked for", () => {
    expect(findPictures("cd1s").map(({ value }) => value)).toContain("LD_POKE:cd1s");
    expect(findPictures("").length).toBe(SPRITE_LIBRARIES.reduce((sum, { textures }) => sum + textures.length, 0));
    expect(findPictures("qwertz")).toEqual([]);
  });

  it("should know what a picture shows of no other than those there are", () => {
    const all = new Set(SPRITE_LIBRARIES.flatMap(({ name, textures }) => textures.map(texture => `${name}:${texture}`)));

    expect([...ICON_WORDS.keys()].filter(name => !all.has(name))).toEqual([]);
  });
});

describe("findModels", () => {
  it("should find a model by its name and its number, and a whole group by what it is", () => {
    expect(findModels("infernus")[0]?.value).toBe("411");
    expect(findModels("411")[0]?.about).toContain("Infernus");
    expect(findModels("weapon").every(({ about }) => about.includes("weapon"))).toBe(true);
    expect(findModels("weapon").length).toBeGreaterThan(20);
  });
});

describe("findColors", () => {
  it("should find the colors with a name, and have the paints of vehicles in the whole list", () => {
    expect(findColors("red")).toContainEqual({ value: "#FF0000FF", about: "Bright red" });
    expect(findColors("").some(({ about }) => about.startsWith("vehicle paint"))).toBe(true);
    expect(findColors("vehicle paint")).toHaveLength(256);
    expect(findColors("paint 200").map(({ value }) => value)).toContain("200");
    expect(findColors("paint 200").length).toBeLessThan(9);
  });
});
