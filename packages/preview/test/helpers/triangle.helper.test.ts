import type { TRgba } from "../builders/texture.builder.ts";

import { EFilterMode } from "@satd/assets";
import { describe, expect, it } from "vitest";

import { EReflection } from "../../src/enums/reflection.enum.ts";
import { createTarget } from "../../src/helpers/target.helper.ts";
import { drawTriangle } from "../../src/helpers/triangle.helper.ts";
import { buildState, buildTexturedState, buildVertex, listDrawn, readPixel } from "../builders/target.builder.ts";
import { buildFlatImage, buildImage, buildTexture } from "../builders/texture.builder.ts";



const CLEAR: TRgba = [0, 0, 0, 0];
const RED: TRgba = [255, 0, 0, 255];
const GREEN: TRgba = [0, 255, 0, 255];
const BLUE: TRgba = [0, 0, 255, 255];

describe("drawTriangle", () => {
  describe("the fill rule", () => {
    it("should draw the pixels whose centers lie inside, with the top and the left edge and without the others", () => {
      const target = createTarget(0);

      // The corners are the centers of the pixels (10, 10), (14, 10) and (10, 14): they run clockwise in the picture.
      drawTriangle(target, [buildVertex(10, 10), buildVertex(14, 10), buildVertex(10, 14)], buildState());

      expect(listDrawn(target, CLEAR)).toEqual([
        [10, 10],
        [11, 10],
        [12, 10],
        [13, 10],
        [10, 11],
        [11, 11],
        [12, 11],
        [10, 12],
        [11, 12],
        [10, 13],
      ]);
    });

    it("should draw the same pixels whichever way the corners run", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(10, 10), buildVertex(10, 14), buildVertex(14, 10)], buildState());

      expect(listDrawn(target, CLEAR)).toHaveLength(10);
      expect(readPixel(target, 13, 10)).toEqual([255, 255, 255, 255]);
      expect(readPixel(target, 14, 10)).toEqual([0, 0, 0, 0]);
      expect(readPixel(target, 10, 14)).toEqual([0, 0, 0, 0]);
    });

    it("should leave out the bottom and the right edge of the other half of a square", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(14, 10), buildVertex(14, 14), buildVertex(10, 14)], buildState());

      // The edge it shares with the first half is its left edge here, so the pixels on it are drawn by this half.
      expect(listDrawn(target, CLEAR)).toEqual([[13, 11], [12, 12], [13, 12], [11, 13], [12, 13], [13, 13]]);
    });

    it("should draw each pixel of two triangles that share an edge once, and leave none out", () => {
      const target = createTarget(0x000000FF);
      const half = buildState({ isBlended: true });
      const color: TRgba = [255, 255, 255, 127.5];

      drawTriangle(target, [buildVertex(10, 10, { color }), buildVertex(14, 10, { color }), buildVertex(10, 14, { color })], half);
      drawTriangle(target, [buildVertex(14, 10, { color }), buildVertex(14, 14, { color }), buildVertex(10, 14, { color })], half);

      // A pixel that was blended once is half white over black. Blended twice, it would be three quarters white.
      // Its alpha is blended the same way: 127.5 * 127.5 / 255 + 255 * 127.5 / 255, which is 191.25.
      expect(listDrawn(target, [0, 0, 0, 255])).toHaveLength(16);
      expect(listDrawn(target, [128, 128, 128, 191])).toHaveLength(256 * 256 - 16);
    });

    it("should not draw a pixel whose center lies between the corners of a thin triangle", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(10.25, 10.25), buildVertex(10.75, 10.25), buildVertex(10.25, 10.75)], buildState());

      expect(listDrawn(target, CLEAR)).toEqual([]);
    });

    it("should keep the corners where they are, between the centers of pixels", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(9.5, 9.5), buildVertex(12.5, 9.5), buildVertex(9.5, 12.5)], buildState());

      expect(listDrawn(target, CLEAR)).toEqual([[10, 10], [11, 10], [10, 11]]);
    });

    it("should draw nothing for a triangle with no area", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(10, 10), buildVertex(12, 12), buildVertex(14, 14)], buildState());
      drawTriangle(target, [buildVertex(10, 10), buildVertex(10, 10), buildVertex(14, 14)], buildState());

      expect(listDrawn(target, CLEAR)).toEqual([]);
    });

    it("should draw only what lies in the picture of a triangle that reaches past its edges", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(-600, -600), buildVertex(2000, -600), buildVertex(-600, 2000)], buildState());

      expect(listDrawn(target, CLEAR)).toHaveLength(256 * 256);
    });
  });

  describe("a target that is not whole", () => {
    it("should draw nothing where the depth buffer holds no depth", () => {
      const target = { pixels: createTarget(0).pixels, depth: new Uint32Array(10 * 256 + 12).fill(0xFFFFFF) };

      drawTriangle(target, [buildVertex(10, 10), buildVertex(14, 10), buildVertex(10, 14)], buildState());

      // The depth buffer ends after the second pixel of the triangle's first row.
      expect(listDrawn(target, CLEAR)).toEqual([[10, 10], [11, 10]]);
    });

    it("should blend over nothing where the picture holds no pixel", () => {
      const target = { pixels: new Uint8Array((10 * 256 + 11) * 4), depth: createTarget(0).depth };

      expect(() => drawTriangle(target, [buildVertex(10, 10), buildVertex(14, 10), buildVertex(10, 14)], buildState({ isBlended: true }))).not.toThrow();
      expect([...target.pixels.subarray((10 * 256 + 10) * 4)]).toEqual([255, 255, 255, 255]);
    });
  });

  describe("culling", () => {
    it("should drop a triangle whose corners run clockwise in the picture when back faces are culled", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(10, 10), buildVertex(14, 10), buildVertex(10, 14)], buildState({ cullsBackFaces: true }));

      expect(listDrawn(target, CLEAR)).toEqual([]);
    });

    it("should draw a triangle whose corners run counterclockwise when back faces are culled", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(10, 10), buildVertex(10, 14), buildVertex(14, 10)], buildState({ cullsBackFaces: true }));

      expect(listDrawn(target, CLEAR)).toHaveLength(10);
    });
  });

  describe("depth", () => {
    it("should write the depth of what it draws, as the nearest of the steps of 24 bits", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(10, 10), buildVertex(14, 10), buildVertex(10, 14)], buildState());

      expect(target.depth[10 * 256 + 10]).toBe(8388608);
      expect(target.depth[10 * 256 + 14]).toBe(0xFFFFFF);
    });

    it("should find the depth of a pixel evenly between its corners", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(0, 0, { depth: 0 }), buildVertex(8, 0, { depth: 1 }), buildVertex(0, 8, { depth: 0 })], buildState());

      expect(target.depth[0]).toBe(0);
      expect(target.depth[2]).toBe(Math.floor(0.25 * 0xFFFFFF + 0.5));
      expect(target.depth[4]).toBe(Math.floor(0.5 * 0xFFFFFF + 0.5));
    });

    it("should keep the nearer of two triangles, whichever is drawn first", () => {
      const near = [buildVertex(10, 10, { depth: 0.25, color: RED }), buildVertex(14, 10, { depth: 0.25, color: RED }), buildVertex(10, 14, { depth: 0.25, color: RED })] as const;
      const far = [buildVertex(10, 10, { depth: 0.75, color: BLUE }), buildVertex(14, 10, { depth: 0.75, color: BLUE }), buildVertex(10, 14, { depth: 0.75, color: BLUE })] as const;
      const nearFirst = createTarget(0);
      const farFirst = createTarget(0);

      drawTriangle(nearFirst, near, buildState());
      drawTriangle(nearFirst, far, buildState());
      drawTriangle(farFirst, far, buildState());
      drawTriangle(farFirst, near, buildState());

      expect(readPixel(nearFirst, 11, 11)).toEqual([255, 0, 0, 255]);
      expect(readPixel(farFirst, 11, 11)).toEqual([255, 0, 0, 255]);
    });

    it("should draw the later of two triangles at the same depth over the earlier", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(10, 10, { color: RED }), buildVertex(14, 10, { color: RED }), buildVertex(10, 14, { color: RED })], buildState());
      drawTriangle(target, [buildVertex(10, 10, { color: BLUE }), buildVertex(14, 10, { color: BLUE }), buildVertex(10, 14, { color: BLUE })], buildState());

      expect(readPixel(target, 11, 11)).toEqual([0, 0, 255, 255]);
    });

    it("should take two depths within one step of the buffer for the same depth", () => {
      const target = createTarget(0);
      const step = 1 / 0xFFFFFF;
      const deeper = 0.5 + step * 0.4;

      drawTriangle(target, [buildVertex(10, 10, { color: RED }), buildVertex(14, 10, { color: RED }), buildVertex(10, 14, { color: RED })], buildState());
      drawTriangle(target, [buildVertex(10, 10, { depth: deeper, color: BLUE }), buildVertex(14, 10, { depth: deeper, color: BLUE }), buildVertex(10, 14, { depth: deeper, color: BLUE })], buildState());

      expect(readPixel(target, 11, 11)).toEqual([0, 0, 255, 255]);
    });

    it("should drop what lies one step deeper than what is drawn", () => {
      const target = createTarget(0);
      const deeper = 0.5 + 1 / 0xFFFFFF;

      drawTriangle(target, [buildVertex(10, 10, { color: RED }), buildVertex(14, 10, { color: RED }), buildVertex(10, 14, { color: RED })], buildState());
      drawTriangle(target, [buildVertex(10, 10, { depth: deeper, color: BLUE }), buildVertex(14, 10, { depth: deeper, color: BLUE }), buildVertex(10, 14, { depth: deeper, color: BLUE })], buildState());

      expect(readPixel(target, 11, 11)).toEqual([255, 0, 0, 255]);
    });

    it("should draw what lies on the far plane, where the depth buffer is cleared to", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(10, 10, { depth: 1 }), buildVertex(14, 10, { depth: 1 }), buildVertex(10, 14, { depth: 1 })], buildState());

      expect(listDrawn(target, CLEAR)).toHaveLength(10);
    });
  });

  describe("perspective", () => {
    it("should find a color as far along a face that leans away as the face is, not as the picture is", () => {
      const target = createTarget(0);

      // The left corners are at a distance of 1 and the right one at 4, eight pixels to the right.
      drawTriangle(target, [
        buildVertex(0, 0, { w: 1, color: [0, 0, 0, 255] }),
        buildVertex(8, 0, { w: 4, color: [255, 0, 0, 255] }),
        buildVertex(0, 8, { w: 1, color: [0, 0, 0, 255] }),
      ], buildState());

      // Halfway across the picture the face is a fifth of the way along: 0.5 * (1 / 4) / (0.5 * 1 + 0.5 * (1 / 4)).
      expect(readPixel(target, 4, 0)).toEqual([51, 0, 0, 255]);

      // A quarter across it is 1/13 along, and three quarters across it is 3/7 along.
      expect(readPixel(target, 2, 0)).toEqual([20, 0, 0, 255]);
      expect(readPixel(target, 6, 0)).toEqual([109, 0, 0, 255]);
    });

    it("should read a texture as far along a face that leans away as the face is", () => {
      const target = createTarget(0);
      const stripes = buildTexture([buildImage(5, [RED, GREEN, BLUE, [255, 255, 0, 255], [0, 255, 255, 255]])], { filterMode: EFilterMode.LINEAR_MIP_NEAREST });

      drawTriangle(target, [buildVertex(0, 0, { w: 1, u: 0 }), buildVertex(8, 0, { w: 4, u: 1 }), buildVertex(0, 8, { w: 1, u: 0 })], buildTexturedState(stripes));

      // Halfway across the picture the coordinate is 0.2, the start of the second of the five texels, and not 0.5, the third.
      expect(readPixel(target, 3, 0)).toEqual([255, 0, 0, 255]);
      expect(readPixel(target, 4, 0)).toEqual([0, 255, 0, 255]);
      expect(readPixel(target, 6, 0)).toEqual([0, 0, 255, 255]);
    });

    it("should find a color evenly across the picture on a face that does not lean", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(0, 0, { color: [0, 0, 0, 255] }), buildVertex(8, 0, { color: [255, 0, 0, 255] }), buildVertex(0, 8, { color: [0, 0, 0, 255] })], buildState());

      expect(readPixel(target, 4, 0)).toEqual([128, 0, 0, 255]);
      expect(readPixel(target, 2, 0)).toEqual([64, 0, 0, 255]);
      expect(readPixel(target, 2, 2)).toEqual([64, 0, 0, 255]);
    });

    it("should draw the part in front of the camera of a triangle that reaches behind it", () => {
      const target = createTarget(0);

      drawTriangle(target, [
        { x: 0, y: -2, z: -3, w: -1, red: 255, green: 0, blue: 0, alpha: 255, u: 0, v: 0, shine: 0, reflectionU: 0, reflectionV: 0, reflectionW: 0 },
        { x: -3, y: 0, z: 1, w: 3, red: 255, green: 0, blue: 0, alpha: 255, u: 0, v: 0, shine: 0, reflectionU: 0, reflectionV: 0, reflectionW: 0 },
        { x: 3, y: 0, z: 1, w: 3, red: 255, green: 0, blue: 0, alpha: 255, u: 0, v: 0, shine: 0, reflectionU: 0, reflectionV: 0, reflectionW: 0 },
      ], buildState());

      // The two corners in front land on the columns 0 and 256 of row 128. The near plane cuts the two edges
      // that lead behind the camera three quarters of the way from the corner behind, at (-2.25, -0.5) and (2.25, -0.5)
      // with a distance of 2: the columns -16 and 272 of row 160. What is drawn is the rows 128 to 159, from side to side.
      expect(readPixel(target, 0, 128)).toEqual([255, 0, 0, 255]);
      expect(readPixel(target, 255, 159)).toEqual([255, 0, 0, 255]);
      expect(readPixel(target, 100, 160)).toEqual([0, 0, 0, 0]);
      expect(readPixel(target, 100, 127)).toEqual([0, 0, 0, 0]);
      expect(listDrawn(target, CLEAR)).toHaveLength(32 * 256);
    });

    it("should draw nothing for a triangle with a corner that is not a number", () => {
      const target = createTarget(0);

      drawTriangle(target, [buildVertex(10, 10), buildVertex(Number.NaN, 10), buildVertex(10, 14)], buildState());

      expect(listDrawn(target, CLEAR)).toEqual([]);
    });
  });

  describe("textures", () => {
    it("should multiply the color of a pixel by its texel, alpha included", () => {
      const target = createTarget(0);
      const texture = buildTexture([buildFlatImage(2, [255, 128, 0, 128])]);
      const color: TRgba = [128, 255, 255, 128];

      drawTriangle(target, [buildVertex(10, 10, { color }), buildVertex(14, 10, { color }), buildVertex(10, 14, { color })], buildTexturedState(texture));

      // 128 * 128 / 255 is 64.25.
      expect(readPixel(target, 11, 11)).toEqual([128, 128, 0, 64]);
    });

    it("should read the texture at the center of each pixel", () => {
      const target = createTarget(0);
      const texture = buildTexture([buildImage(4, [RED, GREEN, BLUE, [255, 255, 255, 255]])], { filterMode: EFilterMode.LINEAR_MIP_NEAREST });

      // Four texels over four pixels: the texture coordinate of column c is c / 4, the left edge of its own texel.
      drawTriangle(target, [buildVertex(0, 0, { u: 0 }), buildVertex(8, 0, { u: 2 }), buildVertex(0, 8, { u: 0 })], buildTexturedState(texture));

      expect([0, 1, 2, 3, 4].map(column => readPixel(target, column, 0))).toEqual([RED, GREEN, BLUE, [255, 255, 255, 255], RED]);
    });

    it("should read the level whose texels are nearest to the size of a pixel", () => {
      const levels = [buildFlatImage(4, RED), buildFlatImage(2, GREEN), buildFlatImage(1, BLUE)];
      const texture = buildTexture(levels, { filterMode: EFilterMode.MIP_LINEAR });
      const full = createTarget(0);
      const half = createTarget(0);
      const quarter = createTarget(0);
      const leaning = createTarget(0);

      // The four texels of the full size are spread over 4 pixels, over 2 and over 1.
      drawTriangle(full, [buildVertex(0, 0, { u: 0, v: 0 }), buildVertex(8, 0, { u: 2, v: 0 }), buildVertex(0, 8, { u: 0, v: 2 })], buildTexturedState(texture));
      drawTriangle(half, [buildVertex(0, 0, { u: 0, v: 0 }), buildVertex(8, 0, { u: 4, v: 0 }), buildVertex(0, 8, { u: 0, v: 4 })], buildTexturedState(texture));
      drawTriangle(quarter, [buildVertex(0, 0, { u: 0, v: 0 }), buildVertex(8, 0, { u: 8, v: 0 }), buildVertex(0, 8, { u: 0, v: 8 })], buildTexturedState(texture));

      // Across the picture a pixel covers one texel, and down it four: the longer side counts.
      drawTriangle(leaning, [buildVertex(0, 0, { u: 0, v: 0 }), buildVertex(8, 0, { u: 2, v: 0 }), buildVertex(0, 8, { u: 0, v: 8 })], buildTexturedState(texture));

      expect(readPixel(full, 1, 1)).toEqual(RED);
      expect(readPixel(half, 1, 1)).toEqual(GREEN);
      expect(readPixel(quarter, 1, 1)).toEqual(BLUE);
      expect(readPixel(leaning, 1, 1)).toEqual(BLUE);
    });

    it("should count the texels a pixel covers on a face that leans away by where the pixel is on it", () => {
      const levels = [buildFlatImage(4, RED), buildFlatImage(2, GREEN), buildFlatImage(1, BLUE)];
      const texture = buildTexture(levels, { filterMode: EFilterMode.MIP_LINEAR });
      const target = createTarget(0);

      // Along the top edge the texture coordinate runs from 0 to 16 over 64 pixels, and the distance from 1 to 4.
      // A pixel covers a quarter of a texel at the near end and 16 times as much, 4 texels, at the far one.
      drawTriangle(target, [buildVertex(0, 0, { w: 1, u: 0 }), buildVertex(64, 0, { w: 4, u: 16 }), buildVertex(0, 64, { w: 1, u: 0 })], buildTexturedState(texture));

      // At column 54 a pixel covers 1.85 texels, and at column 62 it covers 3.34.
      expect(readPixel(target, 1, 0)).toEqual(RED);
      expect(readPixel(target, 54, 0)).toEqual(GREEN);
      expect(readPixel(target, 62, 0)).toEqual(BLUE);
    });
  });

  describe("a reflection", () => {
    const picture = buildTexture([buildFlatImage(1, [200, 100, 50, 255])]);
    const corner = { color: [100, 60, 250, 200], reflected: [0, 0, 1] } as const;
    const triangle = [buildVertex(10, 10, corner), buildVertex(14, 10, corner), buildVertex(10, 14, corner)] as const;

    it("should be added to what is drawn by its strength, and change no alpha", () => {
      const target = createTarget(0);

      drawTriangle(target, triangle, buildState({ reflection: { kind: EReflection.ADDED, texture: picture, strength: 0.5, scale: [1, 1], slide: [0, 0] } }));

      // The blue has no room for all of what is added.
      expect(readPixel(target, 11, 11)).toEqual([200, 110, 255, 200]);
    });

    it("should be blended over what is drawn by its strength, and change no alpha", () => {
      const target = createTarget(0);

      drawTriangle(target, triangle, buildState({ reflection: { kind: EReflection.BLENDED, texture: picture, strength: 0.25, scale: [1, 1], slide: [0, 0] } }));

      expect(readPixel(target, 11, 11)).toEqual([125, 70, 200, 200]);
    });

    it("should be laid over what the texture leaves, and lie below a highlight", () => {
      const target = createTarget(0);
      const shiny = { ...corner, color: [255, 255, 255, 255], shine: 20 } as const;
      const dark = buildTexture([buildFlatImage(1, [10, 20, 30, 255])]);

      drawTriangle(target, [buildVertex(10, 10, shiny), buildVertex(14, 10, shiny), buildVertex(10, 14, shiny)], buildState({ texture: dark, reflection: { kind: EReflection.ADDED, texture: picture, strength: 0.5, scale: [1, 1], slide: [0, 0] } }));

      expect(readPixel(target, 11, 11)).toEqual([130, 90, 75, 255]);
    });

    it("should read its picture where the pixel is once the two numbers are divided by the third", () => {
      const target = createTarget(0);
      const color: TRgba = [0, 0, 0, 255];
      const stripes = buildTexture([buildImage(2, [RED, GREEN])], { filterMode: EFilterMode.LINEAR_MIP_NEAREST });

      // Along the top edge the first number runs from 0 to 1 and the third from 1 to 3: column c reads the picture at c / 8
      // over 1 + c / 4, which never leaves its left half. The first number alone would leave it at column 4.
      drawTriangle(target, [buildVertex(0, 0, { color, reflected: [0, 0, 1] }), buildVertex(8, 0, { color, reflected: [1, 0, 3] }), buildVertex(0, 8, { color, reflected: [0, 0, 1] })], buildState({ reflection: { kind: EReflection.ADDED, texture: stripes, strength: 1, scale: [1, 1], slide: [0, 0] } }));

      expect(readPixel(target, 1, 0)).toEqual(RED);
      expect(readPixel(target, 6, 0)).toEqual(RED);
    });

    it("should be left out where the third number is 0", () => {
      const target = createTarget(0);
      const edgewise = { ...corner, reflected: [1, 1, 0] } as const;

      drawTriangle(target, [buildVertex(10, 10, edgewise), buildVertex(14, 10, edgewise), buildVertex(10, 14, edgewise)], buildState({ reflection: { kind: EReflection.ADDED, texture: picture, strength: 0.5, scale: [1, 1], slide: [0, 0] } }));

      expect(readPixel(target, 11, 11)).toEqual([100, 60, 250, 200]);
    });
  });

  describe("a highlight", () => {
    it("should be added to a pixel once it is multiplied by its texture, to all three colors alike and not to the alpha", () => {
      const target = createTarget(0);
      const texture = buildTexture([buildFlatImage(1, [100, 50, 0, 255])]);
      const corner = { color: [255, 255, 255, 200], shine: 30 } as const;

      drawTriangle(target, [buildVertex(10, 10, corner), buildVertex(14, 10, corner), buildVertex(10, 14, corner)], buildTexturedState(texture));

      expect(readPixel(target, 11, 11)).toEqual([130, 80, 30, 200]);
    });

    it("should bring no channel above all of it", () => {
      const target = createTarget(0);
      const corner = { color: [250, 100, 0, 255], shine: 30 } as const;

      drawTriangle(target, [buildVertex(10, 10, corner), buildVertex(14, 10, corner), buildVertex(10, 14, corner)], buildState());

      expect(readPixel(target, 11, 11)).toEqual([255, 130, 30, 255]);
    });

    it("should be found evenly between the corners", () => {
      const target = createTarget(0);
      const color: TRgba = [0, 0, 0, 255];

      drawTriangle(target, [buildVertex(0, 0, { color }), buildVertex(8, 0, { color, shine: 80 }), buildVertex(0, 8, { color })], buildState());

      expect(readPixel(target, 0, 0)).toEqual([0, 0, 0, 255]);
      expect(readPixel(target, 3, 0)).toEqual([30, 30, 30, 255]);
      expect(readPixel(target, 3, 4)).toEqual([30, 30, 30, 255]);
    });
  });

  describe("alpha", () => {
    it("should blend what it draws over the picture by its alpha, all four channels alike", () => {
      const target = createTarget(0x0000FFFF);
      const color: TRgba = [255, 0, 0, 128];

      drawTriangle(target, [buildVertex(10, 10, { color }), buildVertex(14, 10, { color }), buildVertex(10, 14, { color })], buildState({ isBlended: true }));

      // Red: 255 * 128 / 255. Blue: 255 * 127 / 255. Alpha: (128 * 128 + 255 * 127) / 255, which is 191.25.
      expect(readPixel(target, 11, 11)).toEqual([128, 0, 127, 191]);
    });

    it("should square the alpha of what it blends over a picture that holds nothing", () => {
      const target = createTarget(0);
      const color: TRgba = [255, 255, 255, 128];

      drawTriangle(target, [buildVertex(10, 10, { color }), buildVertex(14, 10, { color }), buildVertex(10, 14, { color })], buildState({ isBlended: true }));

      // 128 * 128 / 255 is 64.25.
      expect(readPixel(target, 11, 11)).toEqual([128, 128, 128, 64]);
    });

    it("should replace the picture, alpha included, when nothing is blended", () => {
      const target = createTarget(0x0000FFFF);
      const color: TRgba = [255, 0, 0, 128];

      drawTriangle(target, [buildVertex(10, 10, { color }), buildVertex(14, 10, { color }), buildVertex(10, 14, { color })], buildState());

      expect(readPixel(target, 11, 11)).toEqual([255, 0, 0, 128]);
    });

    it("should draw a pixel with no alpha when nothing is blended", () => {
      const target = createTarget(0x0000FFFF);
      const color: TRgba = [255, 0, 0, 0];

      drawTriangle(target, [buildVertex(10, 10, { color }), buildVertex(14, 10, { color }), buildVertex(10, 14, { color })], buildState({ alphaReference: 1 }));

      expect(readPixel(target, 11, 11)).toEqual([255, 0, 0, 0]);
      expect(target.depth[11 * 256 + 11]).toBe(8388608);
    });

    it("should drop a blended pixel whose alpha is not above the threshold, and write no depth for it", () => {
      const target = createTarget(0x0000FFFF);
      const color: TRgba = [255, 0, 0, 1];

      drawTriangle(target, [buildVertex(10, 10, { color }), buildVertex(14, 10, { color }), buildVertex(10, 14, { color })], buildState({ isBlended: true, alphaReference: 1 }));

      expect(readPixel(target, 11, 11)).toEqual([0, 0, 255, 255]);
      expect(target.depth[11 * 256 + 11]).toBe(0xFFFFFF);
    });

    it("should draw a blended pixel whose alpha is above the threshold, and write its depth", () => {
      const target = createTarget(0x0000FFFF);
      const color: TRgba = [255, 0, 0, 2];

      drawTriangle(target, [buildVertex(10, 10, { color }), buildVertex(14, 10, { color }), buildVertex(10, 14, { color })], buildState({ isBlended: true, alphaReference: 1 }));

      expect(readPixel(target, 11, 11)).toEqual([2, 0, 253, 253]);
      expect(target.depth[11 * 256 + 11]).toBe(8388608);
    });

    it("should write the depth of a pixel that is nearly clear, which hides what is drawn behind it afterwards", () => {
      const target = createTarget(0x0000FFFF);
      const clear: TRgba = [255, 0, 0, 0.3];

      drawTriangle(target, [buildVertex(10, 10, { depth: 0.25, color: clear }), buildVertex(14, 10, { depth: 0.25, color: clear }), buildVertex(10, 14, { depth: 0.25, color: clear })], buildState({ isBlended: true }));
      drawTriangle(target, [buildVertex(10, 10, { color: GREEN }), buildVertex(14, 10, { color: GREEN }), buildVertex(10, 14, { color: GREEN })], buildState());

      expect(readPixel(target, 11, 11)).toEqual([0, 0, 255, 255]);
    });

    it("should drop a blended pixel with no alpha at a threshold of 0", () => {
      const target = createTarget(0x0000FFFF);
      const color: TRgba = [255, 0, 0, 0];

      drawTriangle(target, [buildVertex(10, 10, { color }), buildVertex(14, 10, { color }), buildVertex(10, 14, { color })], buildState({ isBlended: true }));

      expect(target.depth[11 * 256 + 11]).toBe(0xFFFFFF);
    });

    it("should test the alpha a texture leaves of a pixel", () => {
      const target = createTarget(0x0000FFFF);
      const texture = buildTexture([buildImage(2, [[255, 255, 255, 0], [255, 255, 255, 255], [255, 255, 255, 0], [255, 255, 255, 255]])], { filterMode: EFilterMode.LINEAR_MIP_NEAREST });

      // The left texel is clear and the right one solid: the texture coordinate of column c is c / 4.
      drawTriangle(target, [buildVertex(0, 0, { u: 0, v: 0, color: RED }), buildVertex(8, 0, { u: 2, v: 0, color: RED }), buildVertex(0, 8, { u: 0, v: 0, color: RED })], buildState({ texture, isBlended: true, alphaReference: 1 }));

      expect(readPixel(target, 1, 0)).toEqual([0, 0, 255, 255]);
      expect(readPixel(target, 2, 0)).toEqual([255, 0, 0, 255]);
      expect(target.depth[1]).toBe(0xFFFFFF);
      expect(target.depth[2]).toBe(8388608);
    });
  });
});
