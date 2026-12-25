import { describe, expect, it } from "vitest";

import { ESpriteSource } from "../../src/enums/sprite-source.enum.ts";



describe("the sources of sprite libraries", () => {
  it("should name where the client takes a library from", () => {
    expect(Object.values(ESpriteSource)).toEqual(["game", "file", "samp", "weapon"]);
  });
});
