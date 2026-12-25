import { describe, expect, it } from "vitest";

import { ESource } from "../../src/enums/source.enum.ts";



describe("the sources of a quad", () => {
  it("should number a flat color, an alpha map and a picture as the shader reads them", () => {
    expect(ESource).toEqual({ FLAT: 0, ALPHA_MAP: 1, PICTURE: 2 });
  });
});
