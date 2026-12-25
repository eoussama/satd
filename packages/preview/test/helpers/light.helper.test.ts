import type { ILights } from "../../src/types/scene.type.ts";

import { EGeometryFlag } from "@satd/models";
import { describe, expect, it } from "vitest";

import { lightVertex } from "../../src/helpers/light.helper.ts";
import { buildSceneMaterial, CLIENT_LIGHT } from "../builders/scene.builder.ts";



const LIT = EGeometryFlag.LIGHT;
const TINTED = EGeometryFlag.LIGHT | EGeometryFlag.MODULATE;

/**
 * @description
 * The client's light with a sun straight above, which gives all of its red, half of its green and no blue
 */
const NOON: ILights = { ambient: { red: 1, green: 1, blue: 1 }, sun: { color: { red: 1, green: 0.5, blue: 0 }, direction: { x: 0, y: 0, z: 1 } } };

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
