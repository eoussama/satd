import type { IPreview } from "@satd/model";

import type { IGameState } from "../../src/types/source.type.ts";

import { describe, expect, it } from "vitest";

import { EPreviewKind } from "../../src/enums/preview-kind.enum.ts";
import { EPreviewProblem } from "../../src/enums/preview-problem.enum.ts";
import { buildScene } from "../../src/helpers/scene.helper.ts";
import { buildClump, buildFrame, buildSquare } from "../builders/clump.builder.ts";
import { buildObject, buildSkin, buildVehicle } from "../builders/definition.builder.ts";
import { buildHold, buildLimb, buildSkinClump } from "../builders/skin.builder.ts";
import { buildSource } from "../builders/source.builder.ts";
import { buildImage, buildTexture } from "../builders/texture.builder.ts";
import { buildCar, HANDLING } from "../builders/vehicle.builder.ts";



const PREVIEW: IPreview = { model: 0, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1] };
const CRATE = buildSource(buildClump([buildFrame("crate")], [buildSquare(1)]));

/**
 * @description
 * A game at dusk: an orange ambient light, a sun low in the west, and a dirty vehicle
 */
const DUSK: IGameState = { ambient: { red: 0.5, green: 0.25, blue: 0 }, sun: { color: { red: 1, green: 0.5, blue: 0.25 }, direction: { x: -1, y: 0, z: 0 } }, dirt: 8 };

describe("buildScene", () => {
  it("should draw nothing for a number the client never renders, and say so", () => {
    const scene = buildScene({ kind: EPreviewKind.NONE, model: 612, definition: null }, PREVIEW, CRATE);

    expect(scene.parts).toEqual([]);
    expect(scene.issues).toEqual([{ problem: EPreviewProblem.NOT_RENDERED, subject: "612" }]);
  });

  it("should draw nothing for a model with no definition, and say which number it is", () => {
    const scene = buildScene({ kind: EPreviewKind.OBJECT, model: 18631, definition: null }, PREVIEW, CRATE);

    expect(scene.parts).toEqual([]);
    expect(scene.issues).toEqual([{ problem: EPreviewProblem.MISSING_MODEL, subject: "18631" }]);
  });

  it("should draw nothing for a model whose files were not found, and say which model it is", () => {
    const scene = buildScene({ kind: EPreviewKind.VEHICLE, model: 411, definition: buildVehicle(411) }, PREVIEW, null);

    expect(scene.parts).toEqual([]);
    expect(scene.issues).toEqual([{ problem: EPreviewProblem.MISSING_MODEL, subject: "cart" }]);
  });

  it("should draw an object with the client's light alone, an alpha threshold of 0 and no face culled", () => {
    const scene = buildScene({ kind: EPreviewKind.OBJECT, model: 1337, definition: buildObject(1337) }, PREVIEW, CRATE);

    expect(scene.parts).toHaveLength(1);
    expect(scene.issues).toEqual([]);
    expect(scene.lights).toEqual({ ambient: { red: 1, green: 1, blue: 1 }, sun: null });
    expect(scene.alphaReference).toBe(0);
    expect(scene.cullsBackFaces).toBe(false);
  });

  it("should add the game's ambient light to the client's for an object, and leave the sun off", () => {
    const scene = buildScene({ kind: EPreviewKind.OBJECT, model: 1337, definition: buildObject(1337) }, PREVIEW, CRATE, DUSK);

    expect(scene.lights).toEqual({ ambient: { red: 1.5, green: 1.25, blue: 1 }, sun: null });
  });

  it("should draw a vehicle with the game's sun, an alpha threshold of 1 and no face culled", () => {
    const scene = buildScene({ kind: EPreviewKind.VEHICLE, model: 411, definition: buildVehicle(411) }, PREVIEW, buildSource(buildCar(), { handling: HANDLING }), DUSK);

    expect(scene.parts).toHaveLength(8);
    expect(scene.lights).toEqual({ ambient: { red: 1.5, green: 1.25, blue: 1 }, sun: DUSK.sun });
    expect(scene.alphaReference).toBe(1);
    expect(scene.cullsBackFaces).toBe(false);
  });

  it("should hand the dirt of the game's state to a vehicle", () => {
    const grime = buildTexture([buildImage(1, [[0, 0, 0, 255]])], { name: "vehiclegrunge256" });
    const car = buildCar();
    const dirty = { ...car, geometries: car.geometries.map((geometry, index) => index === 1 ? { ...geometry, materials: [{ ...geometry.materials[0], texture: { name: "vehiclegrunge256", maskName: "" } }] } : geometry) };
    const scene = buildScene({ kind: EPreviewKind.VEHICLE, model: 411, definition: buildVehicle(411) }, PREVIEW, buildSource(dirty as typeof car, { handling: HANDLING, dictionaries: [[grime]] }), DUSK);

    expect([...(scene.parts[1]?.materials[0]?.texture?.levels[0]?.pixels ?? [])]).toEqual([127, 127, 127, 255]);
  });

  it("should draw a skin with the game's sun and an alpha threshold of 1", () => {
    const limb = buildLimb();
    const scene = buildScene({ kind: EPreviewKind.SKIN, model: 7, definition: buildSkin(7) }, PREVIEW, buildSource(buildSkinClump(limb), { animation: [buildHold(0, [0, 0, 0, 1])] }), DUSK);

    expect(scene.parts).toHaveLength(1);
    expect(scene.lights.sun).toBe(DUSK.sun);
    expect(scene.alphaReference).toBe(1);
    expect(scene.cullsBackFaces).toBe(false);
  });

  it("should leave the game's own lights off when no state is given", () => {
    const scene = buildScene({ kind: EPreviewKind.SKIN, model: 7, definition: buildSkin(7) }, PREVIEW, buildSource(buildSkinClump(buildLimb()), { animation: [] }));

    expect(scene.lights).toEqual({ ambient: { red: 1, green: 1, blue: 1 }, sun: null });
  });
});
