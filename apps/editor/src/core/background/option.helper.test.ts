import { describe, expect, it } from "vitest";

import { BACKGROUND_OPTIONS } from "../consts/background.const.ts";
import { SCENES } from "../consts/scene.const.ts";
import { listBackgroundOptions, readBackgroundOption, withBackgroundOption } from "./option.helper.ts";



describe("what a new project can be laid over, as one choice", () => {
  it("should be all a project can, with each picture by its name, and one of the user's own at the end", () => {
    const plain = BACKGROUND_OPTIONS.map(({ label }) => label).filter(label => label !== "Picture");

    expect(listBackgroundOptions().map(({ label }) => label)).toEqual([...plain, ...SCENES.map(({ title }) => title), "Your own picture"]);
    expect(plain).toEqual(["Black", "White", "Color", "Checkerboard"]);
  });

  it("should be read back as the one that was taken, with the color kept", () => {
    const options = listBackgroundOptions().map(({ value }) => value);
    const taken = options.map(option => withBackgroundOption({ kind: "color", color: 0x3F6B4FFF }, option));

    expect(taken.map(readBackgroundOption)).toEqual(options);
    expect(new Set(options).size).toBe(options.length);
    expect(taken.every(({ color }) => color === 0x3F6B4FFF)).toBe(true);
    expect(taken.at(-1)).toStrictEqual({ kind: "picture", color: 0x3F6B4FFF });
  });

  it("should be black for what is no option", () => {
    expect(withBackgroundOption({ kind: "white", color: 0xFF }, "other")).toEqual({ kind: "black", color: 0xFF });
  });
});
