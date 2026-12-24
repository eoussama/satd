import { describe, expect, it } from "vitest";

import { ED3dFormat } from "../../src/enums/d3d-format.enum.ts";



describe("the Direct3D formats", () => {
  it("should number the uncompressed formats as Direct3D does", () => {
    expect(ED3dFormat.A8R8G8B8).toBe(21);
    expect(ED3dFormat.X8R8G8B8).toBe(22);
    expect(ED3dFormat.R5G6B5).toBe(23);
    expect(ED3dFormat.X1R5G5B5).toBe(24);
    expect(ED3dFormat.A1R5G5B5).toBe(25);
    expect(ED3dFormat.A4R4G4B4).toBe(26);
    expect(ED3dFormat.P8).toBe(41);
    expect(ED3dFormat.L8).toBe(50);
  });

  it("should write each compressed format as its four characters, the first in the lowest byte", () => {
    for (const name of ["DXT1", "DXT2", "DXT3", "DXT4", "DXT5"] as const) {
      const characters = [0, 8, 16, 24].map(shift => String.fromCharCode((ED3dFormat[name] >>> shift) & 0xFF));

      expect(characters.join("")).toBe(name);
    }
  });

  it("should write DXT1 as 0x31545844", () => {
    expect(ED3dFormat.DXT1).toBe(0x31545844);
  });
});
