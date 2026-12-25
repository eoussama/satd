import type { IPreview } from "@satd/model";

import type { IPreviewSubject } from "../../src/types/model-table.type.ts";

import { EAtomicFlag } from "@satd/models";
import { describe, expect, it } from "vitest";

import { EPreviewKind } from "../../src/enums/preview-kind.enum.ts";
import { EPreviewProblem } from "../../src/enums/preview-problem.enum.ts";
import { transformPoint } from "../../src/helpers/matrix.helper.ts";
import { buildSkinParts } from "../../src/helpers/skin.helper.ts";
import { buildAtomic, buildFrame, buildSquare, buildTexturedMaterial } from "../builders/clump.builder.ts";
import { buildSkin } from "../builders/definition.builder.ts";
import { moveTo, toList } from "../builders/matrix.builder.ts";
import { buildHold, buildLimb, buildSkinClump } from "../builders/skin.builder.ts";
import { buildSource } from "../builders/source.builder.ts";



const HALF = Math.SQRT1_2;
const ORIGIN = { x: 0, y: 0, z: 0 };

/**
 * @description
 * A skin of two bones, with the second turned a quarter about x by its animation
 */
const LIMB = buildLimb();
const CLUMP = buildSkinClump(LIMB);
const WAVE = [buildHold(1, [HALF, 0, 0, HALF])];

/**
 * @description
 * Build what a preview shows: no rotation and a zoom of 1, unless told otherwise
 *
 * @param values - What differs from that
 * @returns The preview
 */
function buildPreview(values: Partial<IPreview> = {}): IPreview {
  return { model: 7, rotation: ORIGIN, zoom: 1, vehicleColors: [-1, -1], ...values };
}

/**
 * @description
 * Build what the client draws for a skin
 *
 * @param model - The model number of the skin
 * @returns The subject
 */
function buildSubject(model: number = 7): IPreviewSubject {
  return { kind: EPreviewKind.SKIN, model, definition: buildSkin(model) };
}

describe("buildSkinParts", () => {
  it("should draw the atomic of the skin in its pose, where the client puts a skin", () => {
    const { parts, issues } = buildSkinParts(buildSubject(), buildPreview(), buildSource(CLUMP, { animation: WAVE }));

    expect(issues).toEqual([]);
    expect(parts).toHaveLength(1);
    expect(parts[0]?.geometry).toBe(LIMB);
    expect([...(parts[0]?.positions ?? [])]).toEqual([0, 0, 0.5, 0, -0.5, 1, 0, 0, 1]);
    expect([...(parts[0]?.normals ?? [])].map(value => Math.round(value * 1e5) / 1e5 + 0)).toEqual([1, 0, 0, 0, -1, 0, 0, 0.5, 0.5]);
    expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -2.25, 50.049999]);
  });

  it("should not use the matrix the file gives the root of the clump", () => {
    const moved = { ...CLUMP, frames: CLUMP.frames.map((frame, index) => index === 0 ? { ...frame, matrix: moveTo(50, 50, 50) } : frame) };

    expect(buildSkinParts(buildSubject(), buildPreview(), buildSource(moved, { animation: WAVE }))).toEqual(buildSkinParts(buildSubject(), buildPreview(), buildSource(CLUMP, { animation: WAVE })));
  });

  it("should turn the skin about its own origin and multiply its distance by the zoom", () => {
    const { parts } = buildSkinParts(buildSubject(), buildPreview({ zoom: 2, rotation: { x: 0, y: 0, z: 90 } }), buildSource(CLUMP, { animation: WAVE }));

    expect(toList(transformPoint({ x: 0, y: 1, z: 0 }, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([-1, -4.5, 50.049999]);
  });

  it("should stand skin 162 higher", () => {
    const { parts } = buildSkinParts(buildSubject(162), buildPreview(), buildSource(CLUMP, { animation: WAVE }));

    expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -2.25, 50.150002]);
  });

  it("should draw a skin as its vertices stand in its file when its animation is not handed in, and say so", () => {
    const { parts, issues } = buildSkinParts(buildSubject(), buildPreview(), buildSource(CLUMP));

    expect(parts[0]?.positions).toBe(LIMB.positions);
    expect(parts[0]?.normals).toBe(LIMB.normals);
    expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_ANIMATION, subject: "" }]);
  });

  it("should draw a skin as its vertices stand in its file when its clump has no list of bones", () => {
    const clump = { ...CLUMP, frames: CLUMP.frames.map(frame => ({ ...frame, bones: null })) };
    const { parts, issues } = buildSkinParts(buildSubject(), buildPreview(), buildSource(clump, { animation: WAVE }));

    expect(parts[0]?.positions).toBe(LIMB.positions);
    expect(issues).toEqual([]);
  });

  it("should place an atomic that has no skin by its frames, below a root that holds no matrix of its own", () => {
    const hat = buildSquare(1);
    const clump = { ...CLUMP, frames: [...CLUMP.frames, buildFrame("hat", 0, moveTo(0, 0, 2))], geometries: [LIMB, hat], atomics: [buildAtomic(0, 0), buildAtomic(3, 1)] };
    const { parts, issues } = buildSkinParts(buildSubject(), buildPreview(), buildSource(clump, { animation: WAVE }));

    expect(issues).toEqual([]);
    expect(parts.map(part => part.geometry)).toEqual([LIMB, hat]);
    expect(parts[1]?.positions).toBe(hat.positions);
    expect(toList(transformPoint(ORIGIN, parts[1]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -2.25, 52.049999]);
  });

  it("should place an atomic that has no skin and names a frame the clump does not have where the skin stands", () => {
    const hat = buildSquare(1);
    const clump = { ...CLUMP, geometries: [hat], atomics: [buildAtomic(40, 0)] };
    const { parts } = buildSkinParts(buildSubject(), buildPreview(), buildSource(clump));

    expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -2.25, 50.049999]);
  });

  it("should not ask for an animation for a clump that has no skin", () => {
    const hat = buildSquare(1);
    const clump = { ...CLUMP, geometries: [hat] };

    expect(buildSkinParts(buildSubject(), buildPreview(), buildSource(clump)).issues).toEqual([]);
  });

  it("should leave out an atomic that is not flagged as rendered", () => {
    const clump = { ...CLUMP, atomics: [buildAtomic(0, 0, EAtomicFlag.COLLISION_TEST)] };

    expect(buildSkinParts(buildSubject(), buildPreview(), buildSource(clump, { animation: WAVE }))).toEqual({ parts: [], issues: [{ problem: EPreviewProblem.MISSING_PART, subject: "walker" }] });
  });

  it("should leave out an atomic whose geometry the clump does not have, and say so", () => {
    const clump = { ...CLUMP, atomics: [buildAtomic(0, 0), buildAtomic(0, 5)] };
    const { parts, issues } = buildSkinParts(buildSubject(), buildPreview(), buildSource(clump, { animation: WAVE }));

    expect(parts).toHaveLength(1);
    expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_PART, subject: "walker" }]);
  });

  it("should name no model for a part that is missing when the skin has no definition", () => {
    const clump = { ...CLUMP, atomics: [] };
    const subject: IPreviewSubject = { kind: EPreviewKind.SKIN, model: 7, definition: null };

    expect(buildSkinParts(subject, buildPreview(), buildSource(clump)).issues).toEqual([{ problem: EPreviewProblem.MISSING_PART, subject: "" }]);
  });

  it("should list the textures of the skin that its dictionaries do not have", () => {
    const limb = { ...LIMB, materials: [buildTexturedMaterial("jeans")] };
    const { issues } = buildSkinParts(buildSubject(), buildPreview(), buildSource(buildSkinClump(limb), { animation: WAVE }));

    expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_TEXTURE, subject: "jeans" }]);
  });

  it("should not draw a skin at all from 84.9 units on", () => {
    // 2.25 * 37.7 is 84.83, and 2.25 * 37.8 is 85.05.
    expect(buildSkinParts(buildSubject(), buildPreview({ zoom: 37.7 }), buildSource(CLUMP, { animation: WAVE })).parts).toHaveLength(1);
    expect(buildSkinParts(buildSubject(), buildPreview({ zoom: 37.8 }), buildSource(CLUMP, { animation: WAVE }))).toEqual({ parts: [], issues: [] });
  });
});
