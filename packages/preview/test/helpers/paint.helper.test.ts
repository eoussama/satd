import type { IPreview } from "@satd/model";

import { describe, expect, it } from "vitest";

import { findPaint, listVehicleColors, toVehicleMaterial } from "../../src/helpers/paint.helper.ts";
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

describe("toVehicleMaterial", () => {
  const lights = buildTexture([buildImage(1, [[1, 1, 1, 255]])], { name: "vehiclelights128" });
  const grime = buildTexture([buildImage(1, [[2, 2, 2, 255]])], { name: "vehiclegrunge256" });
  const colors = [RED, BLUE, null, null];

  it("should give a material that marks paint the color of the vehicle, and keep its alpha", () => {
    const first = buildMaterial({ color: { red: 60, green: 255, blue: 0, alpha: 128 }, ambient: 0.5, diffuse: 0.25 });
    const second = buildMaterial({ color: { red: 255, green: 0, blue: 175, alpha: 255 } });

    expect(toVehicleMaterial(first, [], colors, 0.3)).toEqual({ color: { red: 200, green: 10, blue: 20, alpha: 128 }, ambient: 0.5, diffuse: 0.25, texture: null, highlight: null, reflection: null });
    expect(toVehicleMaterial(second, [], colors, 0.3).color).toEqual(BLUE);
  });

  it("should make paint black when the table of colors has no entry for its number", () => {
    expect(toVehicleMaterial(buildMaterial({ color: { red: 0, green: 255, blue: 255, alpha: 200 } }), [], colors, 0.3).color).toEqual({ red: 0, green: 0, blue: 0, alpha: 200 });
  });

  it("should make a lamp white", () => {
    const lamp = buildTexturedMaterial("VehicleLights128", { color: { red: 255, green: 175, blue: 0, alpha: 255 } });

    expect(toVehicleMaterial(lamp, [[lights]], colors, 0.3)).toEqual({ color: { red: 255, green: 255, blue: 255, alpha: 255 }, ambient: 1, diffuse: 1, texture: lights, highlight: null, reflection: null });
  });

  it("should make white whatever is drawn with the texture of the lamps, also when its color marks no lamp, and keep its alpha", () => {
    const plain = buildTexturedMaterial("vehiclelights128", { color: { red: 9, green: 8, blue: 7, alpha: 77 } });

    expect(toVehicleMaterial(plain, [[lights]], colors, 0.3).color).toEqual({ red: 255, green: 255, blue: 255, alpha: 77 });
  });

  it("should not paint a material that is drawn with the texture of the lamps", () => {
    const painted = buildTexturedMaterial("vehiclelights128", { color: { red: 60, green: 255, blue: 0, alpha: 255 } });

    expect(toVehicleMaterial(painted, [[lights]], colors, 0.3).color).toEqual({ red: 255, green: 255, blue: 255, alpha: 255 });
  });

  it("should make a material black that has the color of a lamp and another texture, as the game draws a marking color", () => {
    expect(toVehicleMaterial(buildMaterial({ color: { red: 255, green: 60, blue: 0, alpha: 90 } }), [], colors, 0.3).color).toEqual({ red: 0, green: 0, blue: 0, alpha: 90 });
  });

  it("should take a material that names the texture of the lamps for no lamp when no dictionary has the texture", () => {
    const lamp = buildTexturedMaterial("vehiclelights128", { color: { red: 255, green: 175, blue: 0, alpha: 255 } });
    const painted = buildTexturedMaterial("vehiclelights128", { color: { red: 60, green: 255, blue: 0, alpha: 255 } });

    expect(toVehicleMaterial(lamp, [], colors, 0.3).color).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(toVehicleMaterial(painted, [], colors, 0.3).color).toEqual(RED);
  });

  it("should leave any other material as its file has it, with the texture it names", () => {
    const body = buildTexture([buildImage(1, [[3, 3, 3, 255]])], { name: "body" });
    const material = buildTexturedMaterial("body", { color: { red: 9, green: 8, blue: 7, alpha: 6 }, ambient: 0.3, diffuse: 0.7 });

    expect(toVehicleMaterial(material, [[lights], [body]], colors, 0.3)).toEqual({ color: { red: 9, green: 8, blue: 7, alpha: 6 }, ambient: 0.3, diffuse: 0.7, texture: body, highlight: null, reflection: null });
    expect(toVehicleMaterial(buildTexturedMaterial("missing"), [[lights]], colors, 0.3).texture).toBeNull();
  });

  it("should draw a number plate in the color the client gives it, and one of the game's designs around it", () => {
    const white = [255, 255, 255, 255] as const;
    const shared = ["carplate", "carpback", "plateback1"].map((name, index) => buildTexture([buildImage(1, [index === 2 ? [9, 8, 7, 255] : white])], { name, addressU: 1, addressV: 1 }));
    const plate = toVehicleMaterial(buildTexturedMaterial("CarPlate"), [shared], colors, 0.3).texture;
    const back = toVehicleMaterial(buildTexturedMaterial("carpback"), [shared], colors, 0.3).texture;

    expect([...(plate?.levels[0]?.pixels ?? [])]).toEqual([0xBE, 0xB6, 0xA8, 255]);
    expect(plate?.hasAlpha).toBe(false);
    expect(back).toEqual({ ...shared[2], addressU: 3, addressV: 3 });
  });

  it("should draw what is around a plate as its file has it when the design is not there, and no plate the dictionaries do not have", () => {
    const back = buildTexture([buildImage(1, [[1, 2, 3, 255]])], { name: "carpback" });

    expect(toVehicleMaterial(buildTexturedMaterial("carpback"), [[back]], colors, 0.3).texture).toBe(back);
    expect(toVehicleMaterial(buildTexturedMaterial("carplate"), [[back]], colors, 0.3).texture).toBeNull();
  });

  it("should draw the dirt texture white, as the client has it in the place of the game's", () => {
    const { texture } = toVehicleMaterial(buildTexturedMaterial("VEHICLEGRUNGE256"), [[grime]], colors, 0.3);

    expect([...(texture?.levels[0]?.pixels ?? [])]).toEqual([255, 255, 255, 255]);
    expect(texture?.hasAlpha).toBe(false);
  });

  it("should draw no dirt texture the dictionaries do not have", () => {
    expect(toVehicleMaterial(buildTexturedMaterial("vehiclegrunge256"), [[lights]], colors, 0.3).texture).toBeNull();
  });

  describe("the highlight", () => {
    const dot = buildTexture([buildImage(1, [[4, 4, 4, 255]])], { name: "vehiclespecdot64" });

    it("should be as strong as its file and the light of the place make it, and as sharp as its file says", () => {
      const { highlight } = toVehicleMaterial(buildMaterial({ highlight: { strength: 0.25, textureName: "VehicleSpecDot64" } }), [[dot]], colors, 0.4);

      // 0.4 of the light, 1.85 times that for the gloss, a quarter of it for the material, and twice that.
      expect(highlight?.strength).toBeCloseTo(0.4 * 1.85 * 0.25 * 2, 12);
      expect(highlight?.power).toBe(25);
    });

    it("should be no stronger than all the light gives", () => {
      expect(toVehicleMaterial(buildMaterial({ highlight: { strength: 1, textureName: "vehiclespecdot64" } }), [[dot]], colors, 0.4).highlight).toEqual({ strength: 1, power: 100 });
    });

    it("should not be there for a material whose file gives it none, or no strength, or a texture no dictionary has", () => {
      expect(toVehicleMaterial(buildMaterial(), [[dot]], colors, 0.4).highlight).toBeNull();
      expect(toVehicleMaterial(buildMaterial({ highlight: { strength: 0, textureName: "vehiclespecdot64" } }), [[dot]], colors, 0.4).highlight).toBeNull();
      expect(toVehicleMaterial(buildMaterial({ highlight: { strength: 0.25, textureName: "vehiclespecdot64" } }), [[]], colors, 0.4).highlight).toBeNull();
    });
  });
});
