import type { IPreview } from "@satd/model";

import { describe, expect, it } from "vitest";

import { findPaint, listVehicleColors, soilTexture, toVehicleMaterial } from "../../src/helpers/paint.helper.ts";
import { buildClump, buildMaterial, buildTexturedMaterial } from "../builders/clump.builder.ts";
import { buildSource } from "../builders/source.builder.ts";
import { buildImage, buildTexture } from "../builders/texture.builder.ts";



const EMPTY = buildClump([], []);
const RED = { red: 200, green: 10, blue: 20, alpha: 255 };
const BLUE = { red: 5, green: 6, blue: 250, alpha: 255 };

/**
 * @description
 * Build what a preview of a vehicle shows
 *
 * @param first - Its first color
 * @param second - Its second color
 * @returns The preview
 */
function buildPreview(first: number, second: number): IPreview {
  return { model: 411, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [first, second] };
}

describe("listVehicleColors", () => {
  it("should take the two colors of the preview when both are set, and keep the other two the game gave", () => {
    expect(listVehicleColors(buildPreview(3, 6), buildSource(EMPTY, { paint: new Uint8Array([40, 41, 42, 43]) }))).toEqual([3, 6, 42, 43]);
  });

  it("should keep the four colors the game gave when either color of the preview is -1", () => {
    const source = buildSource(EMPTY, { paint: [40, 41, 42, 43] });

    expect(listVehicleColors(buildPreview(-1, 6), source)).toEqual([40, 41, 42, 43]);
    expect(listVehicleColors(buildPreview(3, -1), source)).toEqual([40, 41, 42, 43]);
    expect(listVehicleColors(buildPreview(-1, -1), source)).toEqual([40, 41, 42, 43]);
  });

  it("should give four zeros for a model with no list of colors", () => {
    expect(listVehicleColors(buildPreview(-1, -1), buildSource(EMPTY))).toEqual([0, 0, 0, 0]);
    expect(listVehicleColors(buildPreview(1, 2), buildSource(EMPTY))).toEqual([1, 2, 0, 0]);
  });

  it("should take a color number as one byte", () => {
    expect(listVehicleColors(buildPreview(259, 256 + 130), buildSource(EMPTY))).toEqual([3, 130, 0, 0]);
    expect(listVehicleColors(buildPreview(-2, 5), buildSource(EMPTY))).toEqual([254, 5, 0, 0]);
  });

  it("should give zeros for the colors a short list does not hold", () => {
    expect(listVehicleColors(buildPreview(-1, -1), buildSource(EMPTY, { paint: [9] }))).toEqual([9, 0, 0, 0]);
  });
});

describe("findPaint", () => {
  it("should tell which of the four colors a material takes by the color that marks it", () => {
    expect(findPaint(buildMaterial({ color: { red: 60, green: 255, blue: 0, alpha: 255 } }))).toBe(0);
    expect(findPaint(buildMaterial({ color: { red: 255, green: 0, blue: 175, alpha: 255 } }))).toBe(1);
    expect(findPaint(buildMaterial({ color: { red: 0, green: 255, blue: 255, alpha: 255 } }))).toBe(2);
    expect(findPaint(buildMaterial({ color: { red: 255, green: 0, blue: 255, alpha: 255 } }))).toBe(3);
  });

  it("should compare the red, the green and the blue alone", () => {
    expect(findPaint(buildMaterial({ color: { red: 60, green: 255, blue: 0, alpha: 12 } }))).toBe(0);
  });

  it("should give -1 for a material that is no paint", () => {
    expect(findPaint(buildMaterial())).toBe(-1);
    expect(findPaint(buildMaterial({ color: { red: 60, green: 254, blue: 0, alpha: 255 } }))).toBe(-1);
  });
});

describe("soilTexture", () => {
  const grime = buildTexture([buildImage(1, [[160, 80, 0, 77]]), buildImage(1, [[255, 16, 15, 3]])], { name: "vehiclegrunge256" });

  it("should be white throughout for a clean vehicle, with the alpha of the texture", () => {
    expect(soilTexture(grime, 0).levels.map(level => [...level.pixels])).toEqual([[255, 255, 255, 77], [255, 255, 255, 3]]);
  });

  it("should take each channel that many sixteenths of the way from white to the texture, each part with its fraction dropped", () => {
    // Level 8: half of each channel, and half of 255, which is 127 with the fraction dropped.
    expect([...(soilTexture(grime, 8).levels[0]?.pixels ?? [])]).toEqual([80 + 127, 40 + 127, 127, 77]);

    // Level 15: fifteen sixteenths of each channel, and a sixteenth of 255, which is 15.
    expect([...(soilTexture(grime, 15).levels[0]?.pixels ?? [])]).toEqual([150 + 15, 75 + 15, 15, 77]);
    expect([...(soilTexture(grime, 15).levels[1]?.pixels ?? [])]).toEqual([239 + 15, 15 + 15, 14 + 15, 3]);
  });

  it("should hold a level to those the game makes", () => {
    expect(soilTexture(grime, 99)).toEqual(soilTexture(grime, 15));
    expect(soilTexture(grime, -4)).toEqual(soilTexture(grime, 0));
    expect(soilTexture(grime, 8.9)).toEqual(soilTexture(grime, 8));
    expect(soilTexture(grime, Number.NaN)).toEqual(soilTexture(grime, 0));
  });

  it("should keep the name, the filter and the addressing of the texture, and leave the texture as it was", () => {
    const soiled = soilTexture(grime, 4);

    expect(soiled.name).toBe("vehiclegrunge256");
    expect(soiled.filterMode).toBe(grime.filterMode);
    expect([...(grime.levels[0]?.pixels ?? [])]).toEqual([160, 80, 0, 77]);
  });
});

describe("toVehicleMaterial", () => {
  const lights = buildTexture([buildImage(1, [[1, 1, 1, 255]])], { name: "vehiclelights128" });
  const grime = buildTexture([buildImage(1, [[2, 2, 2, 255]])], { name: "vehiclegrunge256" });
  const clean = buildTexture([buildImage(1, [[255, 255, 255, 255]])], { name: "vehiclegrunge256" });
  const colors = [RED, BLUE, null, null];

  it("should give a material that marks paint the color of the vehicle, and keep its alpha", () => {
    const first = buildMaterial({ color: { red: 60, green: 255, blue: 0, alpha: 128 }, ambient: 0.5, diffuse: 0.25 });
    const second = buildMaterial({ color: { red: 255, green: 0, blue: 175, alpha: 255 } });

    expect(toVehicleMaterial(first, [], colors, null)).toEqual({ color: { red: 200, green: 10, blue: 20, alpha: 128 }, ambient: 0.5, diffuse: 0.25, texture: null });
    expect(toVehicleMaterial(second, [], colors, null).color).toEqual(BLUE);
  });

  it("should make paint black when the table of colors has no entry for its number", () => {
    expect(toVehicleMaterial(buildMaterial({ color: { red: 0, green: 255, blue: 255, alpha: 200 } }), [], colors, null).color).toEqual({ red: 0, green: 0, blue: 0, alpha: 200 });
  });

  it("should make a lamp white", () => {
    const lamp = buildTexturedMaterial("VehicleLights128", { color: { red: 255, green: 175, blue: 0, alpha: 255 } });

    expect(toVehicleMaterial(lamp, [[lights]], colors, null)).toEqual({ color: { red: 255, green: 255, blue: 255, alpha: 255 }, ambient: 1, diffuse: 1, texture: lights });
  });

  it("should make white whatever is drawn with the texture of the lamps, also when its color marks no lamp, and keep its alpha", () => {
    const plain = buildTexturedMaterial("vehiclelights128", { color: { red: 9, green: 8, blue: 7, alpha: 77 } });

    expect(toVehicleMaterial(plain, [[lights]], colors, null).color).toEqual({ red: 255, green: 255, blue: 255, alpha: 77 });
  });

  it("should not paint a material that is drawn with the texture of the lamps", () => {
    const painted = buildTexturedMaterial("vehiclelights128", { color: { red: 60, green: 255, blue: 0, alpha: 255 } });

    expect(toVehicleMaterial(painted, [[lights]], colors, null).color).toEqual({ red: 255, green: 255, blue: 255, alpha: 255 });
  });

  it("should make a material black that has the color of a lamp and another texture, as the game draws a marking color", () => {
    expect(toVehicleMaterial(buildMaterial({ color: { red: 255, green: 60, blue: 0, alpha: 90 } }), [], colors, null).color).toEqual({ red: 0, green: 0, blue: 0, alpha: 90 });
  });

  it("should take a material that names the texture of the lamps for no lamp when no dictionary has the texture", () => {
    const lamp = buildTexturedMaterial("vehiclelights128", { color: { red: 255, green: 175, blue: 0, alpha: 255 } });
    const painted = buildTexturedMaterial("vehiclelights128", { color: { red: 60, green: 255, blue: 0, alpha: 255 } });

    expect(toVehicleMaterial(lamp, [], colors, null).color).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(toVehicleMaterial(painted, [], colors, null).color).toEqual(RED);
  });

  it("should leave any other material as its file has it, with the texture it names", () => {
    const body = buildTexture([buildImage(1, [[3, 3, 3, 255]])], { name: "body" });
    const material = buildTexturedMaterial("body", { color: { red: 9, green: 8, blue: 7, alpha: 6 }, ambient: 0.3, diffuse: 0.7 });

    expect(toVehicleMaterial(material, [[lights], [body]], colors, null)).toEqual({ color: { red: 9, green: 8, blue: 7, alpha: 6 }, ambient: 0.3, diffuse: 0.7, texture: body });
    expect(toVehicleMaterial(buildTexturedMaterial("missing"), [[lights]], colors, null).texture).toBeNull();
  });

  it("should give a material that uses the dirt texture the version for how dirty the vehicle is", () => {
    expect(toVehicleMaterial(buildTexturedMaterial("VEHICLEGRUNGE256"), [[grime]], colors, clean).texture).toBe(clean);
  });

  it("should draw the dirt texture as it is when no version of it was made, and nothing when it is not there", () => {
    expect(toVehicleMaterial(buildTexturedMaterial("vehiclegrunge256"), [[grime]], colors, null).texture).toBe(grime);
    expect(toVehicleMaterial(buildTexturedMaterial("vehiclegrunge256"), [], colors, clean).texture).toBeNull();
  });
});
