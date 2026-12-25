import type { IPreviewSubject } from "../../src/types/model-table.type.ts";
import type { ILights } from "../../src/types/scene.type.ts";
import type { IGameState } from "../../src/types/source.type.ts";

import { EGeometryFlag, EVehicleKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { EPreviewKind } from "../../src/enums/preview-kind.enum.ts";
import { lightVertex, measureLight, toLights } from "../../src/helpers/light.helper.ts";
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

  it("should never give less than nothing", () => {
    expect(lightVertex(LIT, buildSceneMaterial({ ambient: -1 }), null, null, CLIENT_LIGHT)).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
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
