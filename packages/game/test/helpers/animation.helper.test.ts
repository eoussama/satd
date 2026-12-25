import { describe, expect, it } from "vitest";

import { EMPTY_GAME_CACHE } from "../../src/consts/cache.const.ts";
import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";
import { loadIdleAnimation } from "../../src/helpers/animation.helper.ts";
import { toLines } from "../builders/bytes.builder.ts";
import { buildGame } from "../builders/game.builder.ts";
import { buildAnimations } from "../builders/model.builder.ts";



describe("loadIdleAnimation", () => {
  it("should read the fourth animation of a group from the file of its peds", async () => {
    const { animation, cache, problems } = await loadIdleAnimation(buildGame(), "man", EMPTY_GAME_CACHE);

    expect(animation?.map(track => track.boneId)).toEqual([7]);
    expect(problems).toEqual([]);
    expect(Array.from(cache.files.keys())).toEqual(["data/animgrp.dat", "anim/ped.ifp"]);
  });

  it("should read the animation of a group whose file is in an archive from there", async () => {
    const { animation, cache } = await loadIdleAnimation(buildGame(), "skate", EMPTY_GAME_CACHE);

    expect(animation?.map(track => track.boneId)).toEqual([9]);
    expect(cache.files.has("models/gta_int.img/skate.ifp")).toBe(true);
  });

  it("should read a group once", async () => {
    const folder = buildGame();
    const first = await loadIdleAnimation(folder, "man", EMPTY_GAME_CACHE);
    const second = await loadIdleAnimation(folder, "man", first.cache);

    expect(second.animation).toBe(first.animation);
    expect(second.cache).toBe(first.cache);
  });

  it("should know the group of the player, which no file lists, without the list", async () => {
    const { animation, problems } = await loadIdleAnimation(buildGame({ "data/animgrp.dat": null }), "player", EMPTY_GAME_CACHE);

    expect(animation).not.toBeNull();
    expect(problems).toEqual([]);
  });

  it("should say what is missing when the list or the animations are", async () => {
    const list = await loadIdleAnimation(buildGame({ "data/animgrp.dat": null }), "man", EMPTY_GAME_CACHE);
    const file = await loadIdleAnimation(buildGame({ "anim/ped.ifp": null }), "man", EMPTY_GAME_CACHE);

    expect([list.animation, file.animation]).toEqual([null, null]);
    expect([list, file].map(({ problems }) => problems.map(problem => [problem.code, problem.path]))).toEqual([[[EGameProblemCode.MISSING_FILE, "data/animgrp.dat"]], [[EGameProblemCode.MISSING_FILE, "anim/ped.ifp"]]]);
  });

  it("should say of a group the list does not have, or that has no fourth animation, and of the lines of the list", async () => {
    const folder = buildGame({ "data/animgrp.dat": toLines("man, ped, walkcycle, 3", "a", "b", "end") });
    const { problems } = await loadIdleAnimation(folder, "man", EMPTY_GAME_CACHE);

    expect(problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_LINE, EGameProblemCode.INVALID_ANIMATIONS]);
    expect(problems[1]?.message).toBe("data/animgrp.dat has no idle animation for the group man. A skin of the group is not in the pose it has in the game.");
    expect((await loadIdleAnimation(folder, "nobody", EMPTY_GAME_CACHE)).animation).toBeNull();
  });

  it("should say of a file that is none of animations, that is cut short, or that lacks the animation", async () => {
    const whole = buildAnimations({ idle_stance: 7 });
    const read = async (bytes: Uint8Array): Promise<string | undefined> => {
      const { animation, problems } = await loadIdleAnimation(buildGame({ "anim/ped.ifp": bytes }), "man", EMPTY_GAME_CACHE);

      expect(animation).toBeNull();
      expect(problems.map(problem => problem.code)).toEqual([EGameProblemCode.INVALID_ANIMATIONS]);

      return problems[0]?.message;
    };

    expect(await read(new Uint8Array(40))).toContain("anim/ped.ifp is not a file of animations the game reads. ");
    expect(await read(whole.subarray(0, whole.length - 1))).toContain("anim/ped.ifp is not a file of animations the game reads. ");
    expect(await read(buildAnimations({ walk: 1 }))).toBe("anim/ped.ifp has no animation named IDLE_STANCE. A skin of the group is not in the pose it has in the game.");
  });
});
