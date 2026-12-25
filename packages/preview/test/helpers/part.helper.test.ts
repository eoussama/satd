import { describe, expect, it } from "vitest";

import { EPreviewProblem } from "../../src/enums/preview-problem.enum.ts";
import { listMissingTextures, toSceneMaterial, toScenePart } from "../../src/helpers/part.helper.ts";
import { buildMaterial, buildSquare, buildTexturedMaterial } from "../builders/clump.builder.ts";
import { moveTo } from "../builders/matrix.builder.ts";
import { buildFlatImage, buildTexture } from "../builders/texture.builder.ts";



const WOOD = buildTexture([buildFlatImage(1, [120, 80, 40, 255])], { name: "wood" });

describe("toSceneMaterial", () => {
  it("should keep the color and the two shares of the light of the material", () => {
    const material = buildMaterial({ color: { red: 1, green: 2, blue: 3, alpha: 4 }, ambient: 0.5, diffuse: 0.25, specular: 9 });

    expect(toSceneMaterial(material, [])).toEqual({ color: { red: 1, green: 2, blue: 3, alpha: 4 }, ambient: 0.5, diffuse: 0.25, texture: null, highlight: null, reflection: null });
  });

  it("should find the texture the material names in the dictionaries of the model", () => {
    expect(toSceneMaterial(buildTexturedMaterial("WOOD"), [[], [WOOD]]).texture).toBe(WOOD);
  });

  it("should give a material no texture when no dictionary has the one it names", () => {
    expect(toSceneMaterial(buildTexturedMaterial("stone"), [[WOOD]]).texture).toBeNull();
  });
});

describe("toScenePart", () => {
  it("should draw a geometry as its file has it, where the matrix puts it", () => {
    const geometry = buildSquare(1, { normals: [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], materials: [buildTexturedMaterial("wood"), buildMaterial()] });
    const part = toScenePart(geometry, moveTo(0, -5, 50), [[WOOD]]);

    expect(part.geometry).toBe(geometry);
    expect(part.positions).toBe(geometry.positions);
    expect(part.normals).toBe(geometry.normals);
    expect(part.matrix).toEqual(moveTo(0, -5, 50));
    expect(part.materials.map(material => material.texture)).toEqual([WOOD, null]);
  });
});

describe("listMissingTextures", () => {
  it("should list each texture no dictionary has once, by the name the first material gives it", () => {
    const first = buildSquare(1, { materials: [buildTexturedMaterial("Stone"), buildTexturedMaterial("wood"), buildMaterial()] });
    const second = buildSquare(1, { materials: [buildTexturedMaterial("STONE"), buildTexturedMaterial("glass")] });

    expect(listMissingTextures([first, second], [[WOOD]])).toEqual([
      { problem: EPreviewProblem.MISSING_TEXTURE, subject: "Stone" },
      { problem: EPreviewProblem.MISSING_TEXTURE, subject: "glass" },
    ]);
  });

  it("should ask for the textures of a highlight and of a reflection for a vehicle alone, and for a highlight only where it has some strength", () => {
    const materials = [
      buildMaterial({ highlight: { strength: 0.3, textureName: "dot" } }),
      buildMaterial({ highlight: { strength: 0, textureName: "spot" } }),
      buildMaterial({ environmentMap: { strength: 1, usesFrameBufferAlpha: false, texture: { name: "sky", maskName: "" } } }),
      buildMaterial({ environmentMap: { strength: 1, usesFrameBufferAlpha: false, texture: null } }),
    ];
    const geometry = buildSquare(1, { materials });

    expect(listMissingTextures([geometry], [[WOOD]], true)).toEqual([
      { problem: EPreviewProblem.MISSING_TEXTURE, subject: "dot" },
      { problem: EPreviewProblem.MISSING_TEXTURE, subject: "sky" },
    ]);
    expect(listMissingTextures([geometry], [[WOOD]])).toEqual([]);
  });

  it("should list nothing when every texture is found, or none is named", () => {
    expect(listMissingTextures([buildSquare(1, { materials: [buildTexturedMaterial("wood"), buildMaterial()] })], [[WOOD]])).toEqual([]);
    expect(listMissingTextures([], [])).toEqual([]);
  });
});
