import type { IMaterial, IReflection } from "@satd/models";

import type { ISceneReflection } from "../../src/types/scene.type.ts";

import { EAddressMode, EFilterMode } from "@satd/assets";
import { describe, expect, it } from "vitest";

import { EReflection } from "../../src/enums/reflection.enum.ts";
import { reflectVertex, toReflection } from "../../src/helpers/reflection.helper.ts";
import { buildMaterial } from "../builders/clump.builder.ts";
import { moveTo } from "../builders/matrix.builder.ts";
import { buildFlatImage, buildTexture } from "../builders/texture.builder.ts";



const SKY = buildTexture([buildFlatImage(1, [10, 20, 30, 255])], { name: "vehicleenvmap128", filterMode: EFilterMode.NEAREST, addressU: EAddressMode.CLAMP, addressV: EAddressMode.MIRROR });
const BAND = buildTexture([buildFlatImage(1, [40, 50, 60, 255])], { name: "xvehicleenv128" });
const DICTIONARIES = [[SKY, BAND]];

/**
 * @description
 * Build a material that reflects a picture
 *
 * @param name - The name of the picture
 * @param lay - What differs from a picture that is laid once and slides with the vehicle, on a material of half the shininess.
 * Null for a material that says nothing of how it is laid.
 * @returns The material
 */
function buildGlossy(name: string, lay: Partial<IReflection> | null = {}): IMaterial {
  return buildMaterial({
    environmentMap: { strength: 1, usesFrameBufferAlpha: false, texture: { name, maskName: "" } },
    reflection: lay && { scaleU: 1, scaleV: 1, slideU: 1, slideV: 1, shininess: 0.5, ...lay },
  });
}

/**
 * @description
 * Round the numbers of a pair to nine decimals, and bring a zero with a sign to a plain one
 *
 * @param pair - The pair
 * @returns The rounded numbers
 */
function round(pair: ReadonlyArray<number> | undefined): ReadonlyArray<number> {
  return (pair ?? []).map(value => Math.round(value * 1e9) / 1e9 + 0);
}

describe("toReflection", () => {
  const near = moveTo(0, -7.5, 50);

  describe("a picture that is added", () => {
    it("should show as much as the material is shiny and the place is lit, in whole steps of 255", () => {
      const reflection = toReflection(buildGlossy("VehicleEnvMap128"), DICTIONARIES, 0.4, near, true);

      // A shininess of 0.5 is kept as 127 of 255. 127 / 255 * 0.4 * 1.85 * 254 is 93.6, of which 93 is used.
      expect(reflection?.kind).toBe(EReflection.ADDED);
      expect(reflection?.strength).toBeCloseTo(93 / 255, 12);
    });

    it("should show no more than all of it", () => {
      expect(toReflection(buildGlossy("vehicleenvmap128", { shininess: 1 }), DICTIONARIES, 1, near, true)?.strength).toBe(1);
    });

    it("should slide by where the vehicle stands on the map, once in 50 units for each step of the slide", () => {
      expect(round(toReflection(buildGlossy("vehicleenvmap128"), DICTIONARIES, 0.4, moveTo(60, -7.5, 50), true)?.slide)).toEqual([-0.2, 0.15]);
      expect(round(toReflection(buildGlossy("vehicleenvmap128", { slideU: 2, slideV: 4 }), DICTIONARIES, 0.4, moveTo(60, -7.5, 50), true)?.slide)).toEqual([-0.6, 0.0375]);
    });

    it("should not slide where its material does not have it slide", () => {
      expect(round(toReflection(buildGlossy("vehicleenvmap128", { slideU: 0, slideV: 0 }), DICTIONARIES, 0.4, near, true)?.slide)).toEqual([0, 0]);
    });

    it("should be scaled and slide in steps of an eighth, as the game keeps the numbers", () => {
      const reflection = toReflection(buildGlossy("vehicleenvmap128", { scaleU: 1.3, scaleV: -0.3, slideV: 1.05 }), DICTIONARIES, 0.4, near, true);

      expect(reflection?.scale).toEqual([1.25, -0.25]);
      expect(round(reflection?.slide)).toEqual([0, 0.15]);
    });

    it("should be laid in full, once, for a material that says nothing of how", () => {
      const reflection = toReflection(buildGlossy("vehicleenvmap128", null), DICTIONARIES, 0.4, near, true);

      // 0.4 * 1.85 * 254 is 187.96.
      expect(reflection?.strength).toBeCloseTo(187 / 255, 12);
      expect(reflection?.scale).toEqual([1, 1]);
    });
  });

  describe("a picture that is blended", () => {
    it("should show as much for every material, as far as the place is lit", () => {
      // 0.4 * 1.85 * 24 is 17.76.
      expect(toReflection(buildGlossy("xvehicleenv128"), DICTIONARIES, 0.4, near, true)).toMatchObject({ kind: EReflection.BLENDED, strength: 17 / 255 });
      expect(toReflection(buildGlossy("xvehicleenv128", { shininess: 0.01 }), DICTIONARIES, 0.4, near, true)?.strength).toBeCloseTo(17 / 255, 12);
    });

    it("should slide by how far the vehicle has come from the middle of the map, the other way round when it faces away from there", () => {
      // 7.5 of 50 units are 0.15. The vehicle has come south.
      const south = { ...near, right: { x: -1, y: 0, z: 0 }, up: { x: 0, y: -1, z: 0 } };

      expect(round(toReflection(buildGlossy("xvehicleenv128"), DICTIONARIES, 0.4, near, true)?.slide)).toEqual([0.15, 0]);
      expect(round(toReflection(buildGlossy("xvehicleenv128"), DICTIONARIES, 0.4, south, true)?.slide)).toEqual([-0.15, 0]);
    });

    it("should run back over every second stretch of the map", () => {
      // 60 units are one stretch and a fifth: back from the end of the first to a fifth, which is 0.8 from where it started.
      expect(round(toReflection(buildGlossy("xvehicleenv128"), DICTIONARIES, 0.4, moveTo(0, -60, 50), true)?.slide)).toEqual([0.8, 0]);
      expect(round(toReflection(buildGlossy("xvehicleenv128"), DICTIONARIES, 0.4, moveTo(0, -110, 50), true)?.slide)).toEqual([0.2, 0]);
    });

    it("should not slide on an atomic whose geometry was drawn before", () => {
      expect(round(toReflection(buildGlossy("xvehicleenv128"), DICTIONARIES, 0.4, near, false)?.slide)).toEqual([0, 0]);
    });

    it("should not slide where its material does not have it slide", () => {
      expect(round(toReflection(buildGlossy("xvehicleenv128", { slideU: 0, slideV: 0 }), DICTIONARIES, 0.4, near, true)?.slide)).toEqual([0, 0]);
    });

    it("should slide down by how far the vehicle leans east or north, a tenth at most, and up from the end when it is upside down", () => {
      const lean = (x: number, y: number, z: number): number => round(toReflection(buildGlossy("xvehicleenv128"), DICTIONARIES, 0.4, { ...near, at: { x, y, z } }, true)?.slide)[1] ?? Number.NaN;

      expect(lean(0.05, 0.02, 0.99)).toBe(0.07);
      expect(lean(0, 0.6, 0.8)).toBe(0.1);
      expect(lean(0, -0.6, 0.8)).toBe(0);
      expect(lean(0.05, 0, -0.99)).toBe(0.95);
      expect(lean(0, 0, -1)).toBe(1);
    });
  });

  it("should read the picture between its texels and past its edges, whatever its dictionary says", () => {
    expect(toReflection(buildGlossy("vehicleenvmap128"), DICTIONARIES, 0.4, near, true)?.texture).toEqual({ ...SKY, filterMode: EFilterMode.LINEAR, addressU: EAddressMode.WRAP, addressV: EAddressMode.WRAP });
  });

  it("should not be there without a picture, with one no dictionary has, or with a shininess that is kept as nothing", () => {
    expect(toReflection(buildMaterial(), DICTIONARIES, 0.4, near, true)).toBeNull();
    expect(toReflection(buildMaterial({ environmentMap: { strength: 1, usesFrameBufferAlpha: false, texture: null } }), DICTIONARIES, 0.4, near, true)).toBeNull();
    expect(toReflection(buildGlossy("vehicleenvmap128"), [[BAND]], 0.4, near, true)).toBeNull();
    expect(toReflection(buildGlossy("vehicleenvmap128", { shininess: 0.003 }), DICTIONARIES, 0.4, near, true)).toBeNull();
    expect(toReflection(buildGlossy("xvehicleenv128", { shininess: 0 }), DICTIONARIES, 0.4, near, true)).toBeNull();
  });
});

describe("reflectVertex", () => {
  const added: ISceneReflection = { kind: EReflection.ADDED, texture: SKY, strength: 1, scale: [2, 4], slide: [0.25, 0.5] };
  const blended: ISceneReflection = { ...added, kind: EReflection.BLENDED };

  it("should read a picture that is added by the way the surface faces in the space of the camera", () => {
    const [u = 0, v = 0, w = 0] = reflectVertex(added, { x: 0.6, y: 0.8, z: 0 }, null) ?? [];

    // The face is turned to the east, which is on the left of the picture, and to the viewer: -0.6, 0 and -0.8.
    expect(u / w).toBeCloseTo(-0.6 * 2 / -0.8 + 0.25, 12);
    expect(v / w).toBeCloseTo(0.5, 12);
    expect(w).toBe(-0.8);
  });

  it("should read it by how far the surface faces up", () => {
    const [u = 0, v = 0, w = 0] = reflectVertex(added, { x: 0, y: 0.8, z: 0.6 }, null) ?? [];

    expect(u / w).toBeCloseTo(0.25, 12);
    expect(v / w).toBeCloseTo(0.6 * 4 / -0.8 + 0.5, 12);
  });

  it("should read a picture that is blended by the second set of texture coordinates, and not scale it", () => {
    expect(reflectVertex(blended, null, [0.5, 0.125])).toEqual([0.75, 0.625, 1]);
  });

  it("should read nothing where there is nothing to read by", () => {
    expect(reflectVertex(added, null, [0.5, 0.125])).toBeNull();
    expect(reflectVertex(blended, { x: 0, y: 1, z: 0 }, null)).toBeNull();
  });
});
