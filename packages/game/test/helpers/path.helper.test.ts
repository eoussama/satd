import { describe, expect, it } from "vitest";

import { splitPath, toPathKey } from "../../src/helpers/path.helper.ts";



describe("splitPath", () => {
  it("should take a path apart at its slashes", () => {
    expect(splitPath("models/txd/LD_SPAC.txd")).toEqual(["models", "txd", "LD_SPAC.txd"]);
  });

  it("should take a path apart at its backslashes, and at both in one path", () => {
    expect(splitPath("models\\txd\\LD_SPAC.txd")).toEqual(["models", "txd", "LD_SPAC.txd"]);
    expect(splitPath("GTA San Andreas\\models/hud.txd")).toEqual(["GTA San Andreas", "models", "hud.txd"]);
  });

  it("should leave out the names that name nothing", () => {
    expect(splitPath("/models//hud.txd")).toEqual(["models", "hud.txd"]);
    expect(splitPath("./models/./hud.txd/")).toEqual(["models", "hud.txd"]);
    expect(splitPath("")).toEqual([]);
    expect(splitPath("/")).toEqual([]);
  });

  it("should keep the names as they are written", () => {
    expect(splitPath("Data/Fonts.DAT")).toEqual(["Data", "Fonts.DAT"]);
    expect(splitPath("a/../b")).toEqual(["a", "..", "b"]);
  });

  it("should give the name of a file with no folder alone", () => {
    expect(splitPath("fonts.dat")).toEqual(["fonts.dat"]);
  });
});

describe("toPathKey", () => {
  it("should write a path in small letters with a slash between its names", () => {
    expect(toPathKey("SAMP\\Vehicles128.TXD")).toBe("samp/vehicles128.txd");
    expect(toPathKey("models/effectsPC.txd")).toBe("models/effectspc.txd");
  });

  it("should give one key to every way of writing one path", () => {
    const key = toPathKey("models/txd/ld_spac.txd");

    expect(toPathKey("MODELS\\TXD\\LD_SPAC.TXD")).toBe(key);
    expect(toPathKey("/models//txd/./LD_SPAC.txd/")).toBe(key);
  });

  it("should give an empty key to a path with no name", () => {
    expect(toPathKey("")).toBe("");
    expect(toPathKey("./")).toBe("");
  });
});
