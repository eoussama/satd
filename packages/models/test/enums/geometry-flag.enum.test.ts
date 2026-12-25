import { describe, expect, it } from "vitest";

import { EGeometryFlag } from "../../src/enums/geometry-flag.enum.ts";



describe("the flags of a geometry", () => {
  it("should give each flag the bit RenderWare gives it", () => {
    expect(EGeometryFlag).toEqual({
      TRI_STRIP: 0x01,
      POSITIONS: 0x02,
      TEXTURED: 0x04,
      PRELIT: 0x08,
      NORMALS: 0x10,
      LIGHT: 0x20,
      MODULATE: 0x40,
      TEXTURED2: 0x80,
    });
  });

  it("should hold one bit each, which together fill the byte the engine keeps", () => {
    const flags = Object.values(EGeometryFlag);

    expect(flags.every(flag => (flag & (flag - 1)) === 0)).toBe(true);
    expect(flags.reduce((all, flag) => all | flag, 0)).toBe(0xFF);
  });
});
