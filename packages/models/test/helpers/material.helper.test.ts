import { describe, expect, it } from "vitest";

import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { ModelFileError } from "../../src/errors/model-file.error.ts";
import { readMaterials } from "../../src/helpers/material.helper.ts";
import { join, toBytes, toFloats, toText } from "../builders/bytes.builder.ts";
import { buildChunk, buildExtension, buildStruct, NEWER_LIBRARY_ID, OLDER_LIBRARY_ID, openChunk } from "../builders/chunk.builder.ts";
import {
  buildEnvironmentEffect,
  buildHighlight,
  buildMaterial,
  buildMaterialEffects,
  buildMaterialList,
  buildMaterialStruct,
  buildReflection,
  buildString,
  buildTexture,
} from "../builders/material.builder.ts";



/**
 * @description
 * What the reader gives for a plain material: opaque white, no texture, surface values of 1 and no marks
 */
const PLAIN = {
  color: { red: 255, green: 255, blue: 255, alpha: 255 },
  ambient: 1,
  specular: 1,
  diffuse: 1,
  texture: null,
  environmentMap: null,
  reflection: null,
  highlight: null,
};

/**
 * @description
 * Read the materials of a material list built from the given entries
 *
 * @param materials - The entries of the list: the chunk of a material, or the index of an entry it shares
 * @returns What the reader gives for the list
 */
function read(...materials: ReadonlyArray<ArrayLike<number> | number>): ReturnType<typeof readMaterials> {
  const bytes = buildMaterialList(materials);

  return readMaterials(bytes, openChunk(bytes));
}

/**
 * @description
 * Read a material list of one material whose texture chunk is the given one
 *
 * @param texture - The bytes of the texture chunk
 * @returns What the reader gives for the list
 */
function readTextured(texture: ArrayLike<number>): ReturnType<typeof readMaterials> {
  return read(buildMaterial({ texture }));
}

describe("readMaterials", () => {
  it("should read the color, the surface values and the texture of each material", () => {
    const [error, materials] = read(
      buildMaterial({ color: [60, 255, 0, 255], ambient: 0.5, specular: 0, diffuse: 1, texture: buildTexture("vehiclegeneric256") }),
      buildMaterial({ color: [255, 0, 175, 128], ambient: 0.25, specular: 0.75, diffuse: 0.5, texture: buildTexture("glass", "glassm") }),
      buildMaterial(),
    );

    expect(error).toBeNull();
    expect(materials).toEqual([
      { ...PLAIN, color: { red: 60, green: 255, blue: 0, alpha: 255 }, ambient: 0.5, specular: 0, diffuse: 1, texture: { name: "vehiclegeneric256", maskName: "" } },
      { ...PLAIN, color: { red: 255, green: 0, blue: 175, alpha: 128 }, ambient: 0.25, specular: 0.75, diffuse: 0.5, texture: { name: "glass", maskName: "glassm" } },
      PLAIN,
    ]);
  });

  it("should read a list of no materials", () => {
    expect(read()).toEqual([null, []]);
  });

  it("should give a shared entry the material of the entry it names", () => {
    const [error, materials] = read(buildMaterial({ ambient: 0.5 }), 0, buildMaterial({ ambient: 0.25 }), 2, 1);

    expect(error).toBeNull();
    expect(materials?.map(material => material.ambient)).toEqual([0.5, 0.5, 0.25, 0.25, 0.5]);
    expect(materials?.[1]).toBe(materials?.[0]);
    expect(materials?.[4]).toBe(materials?.[0]);
    expect(materials?.[3]).toBe(materials?.[2]);
  });

  it("should take any negative number for a material whose chunk follows", () => {
    const bytes = buildChunk(0x08, join(buildStruct(join(toBytes(2, 4), toBytes(-1, 4), toBytes(-7, 4))), buildMaterial({ ambient: 0.5 }), buildMaterial({ ambient: 0.25 })));

    expect(readMaterials(bytes, openChunk(bytes))[1]?.map(material => material.ambient)).toEqual([0.5, 0.25]);
  });

  it("should read a struct shorter than 28 bytes as if zeros followed it", () => {
    const short = buildChunk(0x07, join(buildStruct(buildMaterialStruct({ color: [1, 2, 3, 4], ambient: 0.5 }).subarray(0, 20)), buildExtension()));
    const empty = buildChunk(0x07, join(buildStruct(), buildExtension()));

    expect(read(short)[1]).toEqual([{ ...PLAIN, color: { red: 1, green: 2, blue: 3, alpha: 4 }, ambient: 0.5, specular: 0, diffuse: 0 }]);
    expect(read(empty)[1]).toEqual([{ ...PLAIN, color: { red: 0, green: 0, blue: 0, alpha: 0 }, ambient: 0, specular: 0, diffuse: 0 }]);
  });

  it("should not read past the 28 bytes of a struct that is longer", () => {
    const long = buildChunk(0x07, join(buildStruct(join(buildMaterialStruct({ diffuse: 0.5 }), [9, 9, 9, 9])), buildExtension()));

    expect(read(long)[1]).toEqual([{ ...PLAIN, diffuse: 0.5 }]);
  });

  it("should not look for a texture when the struct says none follows, even if one does", () => {
    expect(read(buildMaterial({ texture: buildTexture("unused"), textured: 0 }))[1]).toEqual([PLAIN]);
  });

  it("should take any value but 0 for a texture that follows", () => {
    expect(read(buildMaterial({ texture: buildTexture("wall"), textured: 2 }))[1]?.[0]?.texture).toEqual({ name: "wall", maskName: "" });
    expect(read(buildMaterial({ texture: buildTexture("wall"), textured: -1 }))[1]?.[0]?.texture).toEqual({ name: "wall", maskName: "" });
  });

  it("should end the name of a texture at its first zero byte, and keep its letter case", () => {
    const texture = buildChunk(0x06, join(buildStruct(toBytes(0x1106, 4)), buildChunk(0x02, join(toText("Wall_64"), [0], toText("junk"))), buildString(""), buildExtension()));

    expect(readTextured(texture)[1]?.[0]?.texture).toEqual({ name: "Wall_64", maskName: "" });
  });

  it("should read a name written in 16-bit characters by the low byte of each", () => {
    const name = buildChunk(0x13, [0x77, 0x00, 0x61, 0x01, 0x6C, 0xFF, 0x6C, 0x00, 0x00, 0x00, 0x78, 0x00]);
    const mask = buildChunk(0x13, [0x6D, 0x00, 0x61]);
    const texture = buildChunk(0x06, join(buildStruct(toBytes(0x1106, 4)), name, mask, buildExtension()));

    expect(readTextured(texture)[1]?.[0]?.texture).toEqual({ name: "wall", maskName: "m" });
  });

  it("should skip what stands between the parts of a texture", () => {
    const texture = buildChunk(0x06, join(buildChunk(0x99, [1]), buildStruct(toBytes(0x1106, 4)), buildChunk(0x99), buildString("wall"), buildChunk(0x99, [1, 2]), buildString("mask")));

    expect(readTextured(texture)[1]?.[0]?.texture).toEqual({ name: "wall", maskName: "mask" });
  });

  it("should read the environment map of a material", () => {
    const [error, materials] = read(buildMaterial({ additions: [buildMaterialEffects(buildEnvironmentEffect(0.25, buildTexture("xvehicleenv128"), 1))] }));

    expect(error).toBeNull();
    expect(materials).toEqual([{ ...PLAIN, environmentMap: { strength: 0.25, usesFrameBufferAlpha: true, texture: { name: "xvehicleenv128", maskName: "" } } }]);
  });

  it("should read an environment map that names no texture", () => {
    expect(read(buildMaterial({ additions: [buildMaterialEffects(buildEnvironmentEffect(0.5))] }))[1]?.[0]?.environmentMap)
      .toEqual({ strength: 0.5, usesFrameBufferAlpha: false, texture: null });
  });

  it("should find an environment map in the second effect, and take the first of two", () => {
    const second = buildMaterialEffects(toBytes(0, 4), buildEnvironmentEffect(0.75, buildTexture("vehicleenvmap128")));
    const both = buildMaterialEffects(buildEnvironmentEffect(0.25, buildTexture("first")), buildEnvironmentEffect(0.5, buildTexture("second")));

    expect(read(buildMaterial({ additions: [second] }))[1]?.[0]?.environmentMap).toEqual({ strength: 0.75, usesFrameBufferAlpha: false, texture: { name: "vehicleenvmap128", maskName: "" } });
    expect(read(buildMaterial({ additions: [both] }))[1]?.[0]?.environmentMap?.texture?.name).toBe("first");
  });

  it("should leave a material whose effects hold nothing without an environment map", () => {
    expect(read(buildMaterial({ additions: [buildMaterialEffects(toBytes(0, 4))] }))[1]).toEqual([PLAIN]);
  });

  it("should leave a material with an effect of another kind without one, whatever the effect holds", () => {
    const bump = buildMaterialEffects(join(toBytes(1, 4), toFloats(1), [1, 2, 3]));
    const dual = buildMaterialEffects(buildEnvironmentEffect(0.25, buildTexture("env")), join(toBytes(4, 4), toBytes(5, 4)));

    expect(read(buildMaterial({ additions: [bump] }))).toEqual([null, [PLAIN]]);
    expect(read(buildMaterial({ additions: [dual] }))).toEqual([null, [PLAIN]]);
  });

  it("should read how the game lays an environment map on, and its highlight", () => {
    const [error, materials] = read(buildMaterial({ additions: [buildReflection(1, 2, 0.5, 0.25, 0.75), buildHighlight(0.5, "vehiclespecdot64")] }));

    expect(error).toBeNull();
    expect(materials).toEqual([{
      ...PLAIN,
      reflection: { scaleU: 1, scaleV: 2, slideU: 0.5, slideV: 0.25, shininess: 0.75 },
      highlight: { strength: 0.5, textureName: "vehiclespecdot64" },
    }]);
  });

  it("should end the name of a highlight's texture at its first zero byte, or after 24 bytes", () => {
    const leftover = buildHighlight(1, join(toText("spec"), [0], toText("junk")));
    const full = buildHighlight(1, toText("abcdefghijklmnopqrstuvwxyz"));
    const short = buildChunk(0x0253F2F6, join(toFloats(0.5), toText("dot")));
    const bare = buildChunk(0x0253F2F6, toFloats(0.25));

    expect(read(buildMaterial({ additions: [leftover] }))[1]?.[0]?.highlight).toEqual({ strength: 1, textureName: "spec" });
    expect(read(buildMaterial({ additions: [full] }))[1]?.[0]?.highlight).toEqual({ strength: 1, textureName: "abcdefghijklmnopqrstuvwx" });
    expect(read(buildMaterial({ additions: [short] }))[1]?.[0]?.highlight).toEqual({ strength: 0.5, textureName: "dot" });
    expect(read(buildMaterial({ additions: [bare] }))[1]?.[0]?.highlight).toEqual({ strength: 0.25, textureName: "" });
  });

  it("should read every mark of a material at once, and step over the additions it has no use for", () => {
    const additions = [
      buildChunk(0x135, [1, 2, 3, 4]),
      buildHighlight(0.5, "vehiclespecdot64"),
      buildMaterialEffects(buildEnvironmentEffect(0.25, buildTexture("xvehicleenv128"))),
      buildChunk(0x1F, toBytes(0x120, 4)),
      buildReflection(1, 1, 1, 1, 0.5),
    ];
    const [error, materials] = read(buildMaterial({ texture: buildTexture("vehiclegrunge256"), additions }));

    expect(error).toBeNull();
    expect(materials).toEqual([{
      ...PLAIN,
      texture: { name: "vehiclegrunge256", maskName: "" },
      environmentMap: { strength: 0.25, usesFrameBufferAlpha: false, texture: { name: "xvehicleenv128", maskName: "" } },
      reflection: { scaleU: 1, scaleV: 1, slideU: 1, slideV: 1, shininess: 0.5 },
      highlight: { strength: 0.5, textureName: "vehiclespecdot64" },
    }]);
  });

  it("should skip what stands between two materials", () => {
    const bytes = buildChunk(0x08, join(buildStruct(join(toBytes(2, 4), toBytes(-1, 4), toBytes(-1, 4))), buildChunk(0x99, [1]), buildMaterial({ ambient: 0.5 }), buildChunk(0x99), buildMaterial({ ambient: 0.25 })));

    expect(readMaterials(bytes, openChunk(bytes))[1]?.map(material => material.ambient)).toEqual([0.5, 0.25]);
  });

  it("should read as many materials as the struct says, and not look at what follows them", () => {
    const bytes = buildMaterialList([buildMaterial({ ambient: 0.5 }), buildMaterial({ ambient: 0.25 }), buildChunk(0x07)], 2);

    expect(readMaterials(bytes, openChunk(bytes))[1]?.map(material => material.ambient)).toEqual([0.5, 0.25]);
  });

  it("should read from bytes that are a view on a longer buffer", () => {
    const bytes = join([9, 9, 9], buildMaterialList([buildMaterial({ color: [9, 8, 7, 6], diffuse: 0.5, texture: buildTexture("wall") })])).subarray(3);

    expect(readMaterials(bytes, openChunk(bytes))[1]).toEqual([{ ...PLAIN, color: { red: 9, green: 8, blue: 7, alpha: 6 }, diffuse: 0.5, texture: { name: "wall", maskName: "" } }]);
  });

  it("should refuse a shared entry that names itself, a later entry or one that is not there", () => {
    for (const [materials, index] of [[[0], 0], [[buildMaterial(), 2, buildMaterial()], 1], [[buildMaterial(), 5], 1]] as const) {
      const [error, read] = readMaterials(buildMaterialList(materials), openChunk(buildMaterialList(materials)));

      expect(error).toBeInstanceOf(ModelFileError);
      expect(error?.code).toBe(EModelFileErrorCode.INVALID_INDEX);
      expect(error?.chunks).toEqual([`material ${index}`]);
      expect(read).toBeNull();
    }

    expect(read(buildMaterial(), 5)[0]?.message).toBe("The material shares entry 5 of its list, which does not come before it, in material 1, at byte 32");
  });

  it("should refuse a list that says it holds fewer than no materials", () => {
    const bytes = buildMaterialList([], -1);
    const [error, materials] = readMaterials(bytes, openChunk(bytes));

    expect(error?.code).toBe(EModelFileErrorCode.INVALID_COUNT);
    expect(error?.message).toBe("The material list says it holds -1 materials, at byte 24");
    expect(materials).toBeNull();
  });

  it("should return an error when the struct holds fewer entries than it says", () => {
    const bytes = buildMaterialList([buildMaterial()], 3);
    const [error] = readMaterials(bytes, openChunk(bytes));

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.message).toBe("A list of 3 materials takes 16 bytes, and 8 are there, at byte 24");
  });

  it("should return an error when the struct of the list is too short to hold a count, or is not there", () => {
    const short = buildChunk(0x08, buildStruct([1, 0]));
    const missing = buildChunk(0x08, buildMaterial());

    expect(readMaterials(short, openChunk(short))[0]?.message).toBe("The struct of the material list takes 4 bytes, and 2 are there, at byte 24");
    expect(readMaterials(missing, openChunk(missing))[0]?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
  });

  it("should return an error when a material's chunk is not there, and say which", () => {
    const bytes = buildChunk(0x08, join(buildStruct(join(toBytes(2, 4), toBytes(-1, 4), toBytes(-1, 4))), buildMaterial()));
    const [error, materials] = readMaterials(bytes, openChunk(bytes));

    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(error?.chunks).toEqual(["material 1"]);
    expect(error?.reason).toBe("There is no chunk of type 0x7");
    expect(materials).toBeNull();
  });

  it("should not look for a material beyond the list", () => {
    const bytes = join(buildChunk(0x08, buildStruct(join(toBytes(1, 4), toBytes(-1, 4)))), buildMaterial());

    expect(readMaterials(bytes, openChunk(bytes))[0]?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
  });

  it("should refuse a material a RenderWare the game does not read wrote", () => {
    const [error] = read(buildChunk(0x07, join(buildStruct(buildMaterialStruct()), buildExtension()), OLDER_LIBRARY_ID));

    expect(error?.code).toBe(EModelFileErrorCode.UNSUPPORTED_VERSION);
    expect(error?.chunks).toEqual(["material 0"]);
  });

  it("should return an error for a material without a struct or without an extension", () => {
    const noStruct = buildChunk(0x07, buildExtension());
    const noExtension = buildChunk(0x07, buildStruct(buildMaterialStruct()));

    expect(read(noStruct)[0]?.reason).toBe("There is no chunk of type 0x1");
    expect(read(noExtension)[0]?.reason).toBe("There is no chunk of type 0x3");
    expect(read(buildMaterial(), noExtension)[0]?.chunks).toEqual(["material 1"]);
  });

  it("should return an error when the struct says a texture follows and none does", () => {
    const [error, materials] = read(buildMaterial({ textured: 1 }));

    expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(error?.reason).toBe("There is no chunk of type 0x6");
    expect(error?.chunks).toEqual(["material 0"]);
    expect(materials).toBeNull();
  });

  it("should return an error for a texture without a struct, without a name or without the name of its mask", () => {
    const noStruct = buildChunk(0x06, join(buildString("wall"), buildString("")));
    const noName = buildChunk(0x06, join(buildStruct(toBytes(0x1106, 4)), buildExtension()));
    const noMask = buildChunk(0x06, join(buildStruct(toBytes(0x1106, 4)), buildString("wall"), buildExtension()));

    expect(readTextured(noStruct)[0]?.reason).toBe("There is no chunk of type 0x1");
    expect(readTextured(noName)[0]?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
    expect(readTextured(noName)[0]?.message).toBe("There is no string that holds the name of a texture, in material 0, at byte 112");
    expect(readTextured(noMask)[0]?.reason).toBe("There is no string that holds the name of the mask of a texture");
  });

  it("should refuse a texture when a chunk on the way to one of its names was written by a RenderWare the game does not read", () => {
    const badSkipped = buildChunk(0x06, join(buildStruct(toBytes(0x1106, 4)), buildChunk(0x99, [], NEWER_LIBRARY_ID), buildString("wall"), buildString("")));
    const badName = buildChunk(0x06, join(buildStruct(toBytes(0x1106, 4)), buildString("wall"), buildChunk(0x02, [0, 0, 0, 0], OLDER_LIBRARY_ID)));

    expect(readTextured(badSkipped)[0]?.code).toBe(EModelFileErrorCode.UNSUPPORTED_VERSION);
    expect(readTextured(badSkipped)[0]?.reason).toBe("A chunk on the way to the name of a texture was written by a RenderWare the game does not read");
    expect(readTextured(badName)[0]?.reason).toBe("A chunk on the way to the name of the mask of a texture was written by a RenderWare the game does not read");
  });

  it("should return an error when a chunk of a texture does not fit in it", () => {
    const texture = buildChunk(0x06, join(buildStruct(toBytes(0x1106, 4)), buildString("wall").subarray(0, 14)));

    expect(readTextured(texture)[0]?.code).toBe(EModelFileErrorCode.OVERRUN);
  });

  it("should return an error when the effects of a material end before one of them does", () => {
    const cases: ReadonlyArray<readonly [ArrayLike<number>, string]> = [
      [buildChunk(0x120, [2, 0]), "The flags of the effects of a material takes 4 bytes, and 2 are there"],
      [buildChunk(0x120, toBytes(2, 4)), "The kind of an effect of a material takes 4 bytes, and 0 are there"],
      [buildChunk(0x120, join(toBytes(2, 4), toBytes(0, 4), [0, 0])), "The kind of an effect of a material takes 4 bytes, and 2 are there"],
      [buildChunk(0x120, join(toBytes(2, 4), toBytes(2, 4), toFloats(1), toBytes(0, 4))), "An environment map takes 12 bytes, and 8 are there"],
      [buildChunk(0x120, join(toBytes(2, 4), buildEnvironmentEffect(1))), "The kind of an effect of a material takes 4 bytes, and 0 are there"],
    ];

    for (const [addition, reason] of cases) {
      const [error, materials] = read(buildMaterial({ additions: [addition] }));

      expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
      expect(error?.reason).toBe(reason);
      expect(error?.chunks).toEqual(["material 0"]);
      expect(materials).toBeNull();
    }
  });

  it("should return an error when an environment map says a texture follows and none does", () => {
    const followed = buildMaterialEffects(join(toBytes(2, 4), toFloats(1), toBytes(0, 4), toBytes(1, 4)));
    const last = buildMaterialEffects(join(toBytes(2, 4), toFloats(1), toBytes(0, 4), toBytes(1, 4)), []);

    for (const effects of [followed, last]) {
      const [error, materials] = read(buildMaterial({ additions: [effects] }));

      expect(error?.code).toBe(EModelFileErrorCode.MISSING_CHUNK);
      expect(error?.reason).toBe("There is no chunk of type 0x6");
      expect(materials).toBeNull();
    }
  });

  it("should return an error when one of the game's own chunks is too short", () => {
    const reflection = buildChunk(0x0253F2FC, toFloats(1, 1, 1, 1));
    const highlight = buildChunk(0x0253F2F6, [0, 0, 128]);

    expect(read(buildMaterial({ additions: [reflection] }))[0]?.message).toBe("The lay of an environment map takes 20 bytes, and 16 are there, in material 0, at byte 108");
    expect(read(buildMaterial({ additions: [highlight] }))[0]?.reason).toBe("The strength of a highlight takes 4 bytes, and 3 are there");
  });

  it("should return an error when an addition does not fit in the extension of a material", () => {
    const material = buildChunk(0x07, join(buildStruct(buildMaterialStruct()), buildChunk(0x03, buildReflection(1, 1, 1, 1, 1).subarray(0, 20))));

    expect(read(material)[0]?.code).toBe(EModelFileErrorCode.OVERRUN);
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = buildMaterialList([buildMaterial({ texture: buildTexture("wall"), additions: [buildHighlight(1, "dot")] }), 0]);
    const copy = bytes.slice();

    readMaterials(bytes, openChunk(bytes));

    expect(bytes).toEqual(copy);
  });
});
