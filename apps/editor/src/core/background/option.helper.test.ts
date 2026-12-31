import { describe, expect, it } from "vitest";

import { NO_SCENE, SCENES } from "../consts/scene.const.ts";
import { listSceneOptions } from "./scene-option.helper.ts";



describe("what a new project can be laid over", () => {
  it("should be black first, and then each picture the editor comes with, by its name", () => {
    expect(listSceneOptions()).toEqual([{ value: NO_SCENE, label: "Black" }, ...SCENES.map(({ name, title }) => ({ value: name, label: title }))]);
    // No picture is called what stands for none.
    expect(SCENES.some(({ name }) => name === NO_SCENE)).toBe(false);
  });
});
