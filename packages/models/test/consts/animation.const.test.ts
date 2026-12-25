import { describe, expect, it } from "vitest";

import { IDLE_ANIMATION_PLACE, PLAYER_ANIMATION_GROUP } from "../../src/consts/animation.const.ts";



describe("the animations of a skin", () => {
  it("should have the idle one fourth in a group", () => {
    expect(IDLE_ANIMATION_PLACE).toBe(3);
  });

  it("should stand the player in the idle animation most skins have, from the animation file of the peds", () => {
    expect(PLAYER_ANIMATION_GROUP.name).toBe("player");
    expect(PLAYER_ANIMATION_GROUP.fileName).toBe("ped");
    expect(PLAYER_ANIMATION_GROUP.animations).toHaveLength(6);
    expect(PLAYER_ANIMATION_GROUP.animations[IDLE_ANIMATION_PLACE]).toBe("IDLE_STANCE");
  });
});
