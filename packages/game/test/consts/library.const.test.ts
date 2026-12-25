import { ESpriteLibrary } from "@satd/model";
import { describe, expect, it } from "vitest";

import { GAME_DICTIONARIES, SAMP_LIBRARIES } from "../../src/consts/library.const.ts";



describe("the dictionaries of the game", () => {
  it("should give each dictionary the game makes itself the place of its file", () => {
    expect(Array.from(GAME_DICTIONARIES)).toEqual([
      ["hud", "models/hud.txd"],
      ["particle", "models/particle.txd"],
      ["fonts", "models/fonts.txd"],
      ["ps2btns", "models/pcbtns.txd"],
      ["vehicle", "models/generic/vehicle.txd"],
      ["fx", "models/effectsPC.txd"],
      ["grass_pc", "models/grass/plant1.txd"],
    ]);
  });

  it("should name each in small letters, in no more than the 10 characters the client looks for one by", () => {
    for (const name of GAME_DICTIONARIES.keys()) {
      expect(name).toBe(name.toLowerCase());
      expect(name.length).toBeLessThanOrEqual(10);
    }
  });

  it("should know the dictionary of the HUD by the name the client has for it", () => {
    expect(GAME_DICTIONARIES.has(ESpriteLibrary.HUD)).toBe(true);
  });
});

describe("the libraries of SA-MP", () => {
  it("should give each of the two the file SA-MP installs for it", () => {
    expect(Array.from(SAMP_LIBRARIES)).toEqual([
      ["samaps", "SAMP/samaps.txd"],
      ["vehicleprev", "SAMP/vehicles128.txd"],
    ]);
  });

  it("should be the libraries the client has a file of its own for", () => {
    expect(Array.from(SAMP_LIBRARIES.keys())).toEqual([ESpriteLibrary.SAMAPS, ESpriteLibrary.VEHICLE_PREVIEW]);
  });
});
