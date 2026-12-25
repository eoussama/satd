import type { IPreviewSubject } from "../../src/types/model-table.type.ts";
import type { ILights } from "../../src/types/scene.type.ts";
import type { IGameState } from "../../src/types/source.type.ts";

import { EGeometryFlag, EVehicleKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { EPreviewKind } from "../../src/enums/preview-kind.enum.ts";
import { lightVertex, measureLight, shineVertex, toLights } from "../../src/helpers/light.helper.ts";
import { buildObject, buildSkin, buildVehicle } from "../builders/definition.builder.ts";
import { buildSceneMaterial, CLIENT_LIGHT } from "../builders/scene.builder.ts";



const LIT = EGeometryFlag.LIGHT;
const TINTED = EGeometryFlag.LIGHT | EGeometryFlag.MODULATE;

/**
 * @description
 * The client's light with a sun straight above, which gives all of its red, half of its green and no blue
 */
const NOON: ILights = { ambient: { red: 1, green: 1, blue: 1 }, sun: { color: { red: 1, green: 0.5, blue: 0 }, direction: { x: 0, y: 0, z: 1 } } };

const CAR: IPreviewSubject = { kind: EPreviewKind.VEHICLE, model: 411, definition: buildVehicle(411) };
const BOAT: IPreviewSubject = { kind: EPreviewKind.VEHICLE, model: 473, definition: buildVehicle(473, EVehicleKind.BOAT) };
const SKIN: IPreviewSubject = { kind: EPreviewKind.SKIN, model: 7, definition: buildSkin(7) };
const CRATE: IPreviewSubject = { kind: EPreviewKind.OBJECT, model: 1337, definition: buildObject(1337) };

/**
 * @description
 * A game with no light of its own, whatever is said otherwise
 *
 * @param values - What differs from that
 * @returns The state
 */
function buildState(values: Partial<IGameState> = {}): IGameState {
  return { ambient: { red: 0, green: 0, blue: 0 }, entityAmbient: { red: 0, green: 0, blue: 0 }, sun: 0, night: 0, ...values };
}

describe("lightVertex", () => {
  it("should make a lit vertex white when its material gives all of the client's light back", () => {
    expect(lightVertex(LIT, buildSceneMaterial(), null, null, CLIENT_LIGHT)).toEqual({ red: 255, green: 255, blue: 255, alpha: 255 });
  });

  it("should give back the material's share of the ambient light", () => {
    expect(lightVertex(LIT, buildSceneMaterial({ ambient: 0.5 }), null, null, CLIENT_LIGHT)).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 255 });
  });

  it("should not hold the sum of the ambient lights to 1 before the material takes its share", () => {
    const lights: ILights = { ambient: { red: 1.5, green: 1.2, blue: 1 }, sun: null };

    expect(lightVertex(LIT, buildSceneMaterial({ ambient: 0.5 }), null, null, lights)).toEqual({ red: 191.25, green: 153, blue: 127.5, alpha: 255 });
  });

  it("should add the sun on a normal that points at it", () => {
    const material = buildSceneMaterial({ ambient: 0.5, diffuse: 0.5 });

    expect(lightVertex(LIT, material, { x: 0, y: 0, z: 1 }, null, NOON)).toEqual({ red: 255, green: 191.25, blue: 127.5, alpha: 255 });
  });

  it("should add the sun by how far the normal is turned to it", () => {
    const material = buildSceneMaterial({ ambient: 0.5, diffuse: 0.5 });

    // The normal is 60 degrees off the direction to the sun, whose cosine is a half.
    expect(lightVertex(LIT, material, { x: 0, y: Math.sqrt(0.75), z: 0.5 }, null, NOON)).toEqual({ red: 191.25, green: 159.375, blue: 127.5, alpha: 255 });
  });

  it("should add nothing of the sun on a normal that is turned away from it", () => {
    const material = buildSceneMaterial({ ambient: 0.5, diffuse: 0.5 });

    expect(lightVertex(LIT, material, { x: 0, y: 0, z: -1 }, null, NOON)).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 255 });
    expect(lightVertex(LIT, material, { x: 1, y: 0, z: 0 }, null, NOON)).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 255 });
  });

  it("should add nothing of the sun on a geometry without normals", () => {
    expect(lightVertex(LIT, buildSceneMaterial({ ambient: 0.5, diffuse: 0.5 }), null, null, NOON)).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 255 });
  });

  it("should hold each channel to all of it at the end", () => {
    expect(lightVertex(LIT, buildSceneMaterial(), { x: 0, y: 0, z: 1 }, null, NOON)).toEqual({ red: 255, green: 255, blue: 255, alpha: 255 });
  });

  it("should multiply the light by the color of a material that tints its geometry, and take its alpha", () => {
    const material = buildSceneMaterial({ color: { red: 60, green: 255, blue: 0, alpha: 128 }, ambient: 0.5, diffuse: 0.5 });

    expect(lightVertex(TINTED, material, { x: 0, y: 0, z: 1 }, null, NOON)).toEqual({ red: 60, green: 191.25, blue: 0, alpha: 128 });
  });

  it("should not use the color of a material where the geometry does not say that materials tint it", () => {
    const material = buildSceneMaterial({ color: { red: 60, green: 255, blue: 0, alpha: 128 }, ambient: 0.5 });

    expect(lightVertex(LIT, material, null, null, CLIENT_LIGHT)).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 255 });
  });

  it("should not tint with opaque white, and tint with a white that is not opaque", () => {
    expect(lightVertex(TINTED, buildSceneMaterial({ ambient: 0.5 }), null, null, CLIENT_LIGHT)).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 255 });
    expect(lightVertex(TINTED, buildSceneMaterial({ color: { red: 255, green: 255, blue: 255, alpha: 100 }, ambient: 0.5 }), null, null, CLIENT_LIGHT)).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 100 });
  });

  it("should add the color of the vertex to the light of a lit geometry", () => {
    const material = buildSceneMaterial({ ambient: 0.25 });

    expect(lightVertex(LIT, material, null, { red: 51, green: 102, blue: 255, alpha: 7 }, CLIENT_LIGHT)).toEqual({ red: 114.75, green: 165.75, blue: 255, alpha: 255 });
  });

  it("should tint the color of the vertex with the rest of a lit geometry", () => {
    const material = buildSceneMaterial({ color: { red: 255, green: 127.5, blue: 0, alpha: 255 }, ambient: 0.25 });

    expect(lightVertex(TINTED, material, null, { red: 51, green: 102, blue: 255, alpha: 7 }, CLIENT_LIGHT)).toEqual({ red: 114.75, green: 82.875, blue: 0, alpha: 255 });
  });

  it("should show the color of the vertex as it is on a geometry that is not lit", () => {
    expect(lightVertex(0, buildSceneMaterial({ ambient: 0.25 }), { x: 0, y: 0, z: 1 }, { red: 51, green: 102, blue: 255, alpha: 7 }, NOON)).toEqual({ red: 51, green: 102, blue: 255, alpha: 7 });
  });

  it("should multiply the color of an unlit vertex by the color of a material that tints its geometry, alpha included", () => {
    const material = buildSceneMaterial({ color: { red: 255, green: 127.5, blue: 0, alpha: 51 } });

    expect(lightVertex(EGeometryFlag.MODULATE, material, null, { red: 50, green: 100, blue: 255, alpha: 200 }, CLIENT_LIGHT)).toEqual({ red: 50, green: 50, blue: 0, alpha: 40 });
  });

  it("should make a vertex black and opaque when its geometry is not lit and has no vertex colors", () => {
    expect(lightVertex(0, buildSceneMaterial(), { x: 0, y: 0, z: 1 }, null, NOON)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
    expect(lightVertex(EGeometryFlag.MODULATE, buildSceneMaterial({ color: { red: 9, green: 9, blue: 9, alpha: 9 } }), null, null, NOON)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
  });

  it("should add three quarters to the ambient light on a material with a highlight", () => {
    const material = buildSceneMaterial({ ambient: 0.5, highlight: { strength: 0.2, power: 30 } });

    // Half of the client's light and of 0.75 as much again is 0.875, and the paint takes its share of that.
    expect(lightVertex(LIT, material, null, null, CLIENT_LIGHT)).toEqual({ red: 223.125, green: 223.125, blue: 223.125, alpha: 255 });
    expect(lightVertex(TINTED, { ...material, color: { red: 200, green: 100, blue: 0, alpha: 90 } }, null, null, CLIENT_LIGHT)).toEqual({ red: 175, green: 87.5, blue: 0, alpha: 90 });
  });

  it("should count that light for as much of the ambient light as there is", () => {
    const lights: ILights = { ambient: { red: 1.2, green: 1, blue: 1 }, sun: null };
    const { red } = lightVertex(LIT, buildSceneMaterial({ ambient: 0.4, highlight: { strength: 0.2, power: 30 } }), null, null, lights);

    expect(red).toBeCloseTo(0.4 * 1.2 * 1.75 * 255, 10);
  });

  it("should light a material with a highlight from the south-west by a quarter, also while the sun is off", () => {
    const material = buildSceneMaterial({ ambient: 0.25, diffuse: 0.5, highlight: { strength: 0.2, power: 30 } });
    const west = lightVertex(LIT, material, { x: -1, y: 0, z: 0 }, null, CLIENT_LIGHT);
    const east = lightVertex(LIT, material, { x: 1, y: 0, z: 0 }, null, CLIENT_LIGHT);

    // A wall that faces west is turned to the sun by half: 0.5 of its diffuse share of 0.25.
    expect(west.red).toBeCloseTo((0.25 * 1.75 + 0.5 * 0.25 * 0.5) * 255, 10);
    expect(east.red).toBeCloseTo(0.25 * 1.75 * 255, 10);
  });

  it("should have the vertex color give that light back where a material tints a geometry with vertex colors", () => {
    const material = buildSceneMaterial({ color: { red: 255, green: 127.5, blue: 0, alpha: 255 }, ambient: 0.25, highlight: { strength: 0.2, power: 30 } });

    // Red: 0.25 + 0.2 * (1 + 0.75). Green: 0.5 * 0.25 + 0.4 * (0.5 + 0.75). Blue: the paint has none, and 0.2 * 0.75 is left.
    const { red, green, blue } = lightVertex(TINTED, material, null, { red: 51, green: 102, blue: 51, alpha: 7 }, CLIENT_LIGHT);

    expect(red).toBeCloseTo(0.6 * 255, 10);
    expect(green).toBeCloseTo(0.625 * 255, 10);
    expect(blue).toBeCloseTo(0.15 * 255, 10);
  });

  it("should add the vertex color as it is where no material tints the geometry, highlight or not", () => {
    const material = buildSceneMaterial({ ambient: 0.25, highlight: { strength: 0.2, power: 30 } });

    expect(lightVertex(LIT, material, null, { red: 51, green: 102, blue: 0, alpha: 7 }, CLIENT_LIGHT).red).toBeCloseTo((0.25 * 1.75 + 0.2) * 255, 10);
  });

  it("should never give less than nothing", () => {
    expect(lightVertex(LIT, buildSceneMaterial({ ambient: -1 }), null, null, CLIENT_LIGHT)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
  });
});

describe("shineVertex", () => {
  const glossy = buildSceneMaterial({ highlight: { strength: 0.5, power: 4 } });

  it("should give the most where the normal points halfway between the sun and the viewer", () => {
    expect(shineVertex(glossy, { x: -0.5, y: 0.5, z: Math.SQRT1_2 })).toBeCloseTo(0.5 * 0.65 * 255, 10);
  });

  it("should give less the further the normal is turned from there, by the power of the highlight", () => {
    // A roof is 45 degrees off, whose cosine to the fourth is a quarter.
    expect(shineVertex(glossy, { x: 0, y: 0, z: 1 })).toBeCloseTo(0.5 * 0.65 * 0.25 * 255, 10);
    expect(shineVertex(buildSceneMaterial({ highlight: { strength: 0.5, power: 8 } }), { x: 0, y: 0, z: 1 })).toBeCloseTo(0.5 * 0.65 * 0.0625 * 255, 10);
  });

  it("should give nothing on a face that is turned away from the sun, however near halfway it points", () => {
    expect(shineVertex(glossy, { x: 0, y: 1, z: 0 })).toBe(0);
  });

  it("should give nothing on a face that is turned away from halfway", () => {
    expect(shineVertex(glossy, { x: 0, y: -1, z: 0 })).toBe(0);
  });

  it("should give nothing without a highlight, and nothing without a normal", () => {
    expect(shineVertex(buildSceneMaterial(), { x: -0.5, y: 0.5, z: Math.SQRT1_2 })).toBe(0);
    expect(shineVertex(glossy, null)).toBe(0);
  });
});

describe("measureLight", () => {
  it("should take the place of a new vehicle to be 8 steps of 15 lit by day, of which half counts, above the least there is", () => {
    expect(measureLight(CAR, buildState())).toBeCloseTo(0.05 + 0.95 * 4 / 15, 12);
  });

  it("should take it to be half as lit by night, and in between while the day breaks", () => {
    expect(measureLight(CAR, buildState({ night: 1 }))).toBeCloseTo(0.05 + 0.95 * 2 / 15, 12);
    expect(measureLight(CAR, buildState({ night: 0.5 }))).toBeCloseTo(0.05 + 0.95 * 3 / 15, 12);
  });

  it("should add the mean of the ambient light of the world, and nothing of that of skins and vehicles", () => {
    const state = buildState({ ambient: { red: 0.3, green: 0.2, blue: 0.1 }, entityAmbient: { red: 1, green: 1, blue: 1 } });

    expect(measureLight(CAR, state)).toBeCloseTo(0.05 + 0.95 * (4 / 15 + 0.2), 12);
  });

  it("should take the place of a boat to be half lit and that of a skin to be lit in full, by day and by night", () => {
    expect(measureLight(BOAT, buildState())).toBeCloseTo(0.05 + 0.95 * 0.5, 12);
    expect(measureLight(BOAT, buildState({ night: 1 }))).toBeCloseTo(0.05 + 0.95 * 0.5, 12);
    expect(measureLight(SKIN, buildState())).toBeCloseTo(1, 12);
    expect(measureLight(SKIN, buildState({ night: 1 }))).toBeCloseTo(1, 12);
  });
});

describe("toLights", () => {
  const noon = buildState({ ambient: { red: 0.3, green: 0.2, blue: 0.1 }, entityAmbient: { red: 0.8, green: 0.6, blue: 0.4 }, sun: 1 });

  it("should give a vehicle the client's light and the ambient light of vehicles, as far as its place is lit", () => {
    const measure = 0.05 + 0.95 * (4 / 15 + 0.2);
    const { ambient } = toLights(CAR, noon);

    expect(ambient.red).toBeCloseTo(1 + 0.8 * measure, 12);
    expect(ambient.green).toBeCloseTo(1 + 0.6 * measure, 12);
    expect(ambient.blue).toBeCloseTo(1 + 0.4 * measure, 12);
  });

  it("should shine a white sun on a vehicle and on a skin from the south-west, as strong as the hour has it and as far as the place is lit", () => {
    const measure = 0.05 + 0.95 * (4 / 15 + 0.2);
    const { sun } = toLights(CAR, { ...noon, sun: 0.5 });

    expect(sun?.color.red).toBeCloseTo(255 / 256 * 0.5 * measure, 12);
    expect(sun?.color.green).toBe(sun?.color.red);
    expect(sun?.color.blue).toBe(sun?.color.red);
    expect(sun?.direction).toEqual({ x: -0.5, y: -0.5, z: Math.SQRT1_2 });
    expect(toLights(SKIN, noon).sun?.color.red).toBeCloseTo(255 / 256 * (0.05 + 0.95 * 1.2), 12);
  });

  it("should shine no sun where it has no strength", () => {
    expect(toLights(CAR, buildState()).sun).toBeNull();
  });

  it("should give an object the client's light and the ambient light of the world as it is, and no sun", () => {
    expect(toLights(CRATE, noon)).toEqual({ ambient: { red: 1.3, green: 1.2, blue: 1.1 }, sun: null });
  });
});
