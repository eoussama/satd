import { describe, expect, it } from "vitest";

import { NO_FILES, sortFiles } from "./given.helper.ts";



/**
 * @description
 * Make a file by its name
 *
 * @param name - The name
 * @returns The file
 */
function file(name: string): File {
  return new File(["x"], name);
}

describe("the files given for a custom model", () => {
  it("should each be taken for what its extension says, in any letter case and order", () => {
    const [given, refused] = sortFiles(NO_FILES, [file("chair.TXD"), file("Chair.dff")]);

    expect([given.shape?.name, given.textures?.name, refused]).toEqual(["Chair.dff", "chair.TXD", null]);
  });

  it("should leave the one that was given before when the other comes by itself", () => {
    const [first] = sortFiles(NO_FILES, [file("chair.dff")]);
    const [second] = sortFiles(first, [file("chair.txd")]);
    const [third] = sortFiles(second, [file("table.dff")]);

    expect([third.shape?.name, third.textures?.name]).toEqual(["table.dff", "chair.txd"]);
  });

  it("should say which file is neither, and take the others", () => {
    const [given, refused] = sortFiles(NO_FILES, [file("readme.txt"), file("chair.dff")]);

    expect(given.shape?.name).toBe("chair.dff");
    expect(refused).toBe("readme.txt is neither a model file (.dff) nor a texture dictionary (.txd).");
  });
});
