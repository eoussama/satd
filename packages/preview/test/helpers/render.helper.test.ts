import type { ILights, ISceneReflection } from "../../src/types/scene.type.ts";
import type { TRgba } from "../builders/texture.builder.ts";

import { EFilterMode } from "@satd/assets";
import { EGeometryFlag } from "@satd/models";
import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { EReflection } from "../../src/enums/reflection.enum.ts";
import { multiplyMatrices, toRotationMatrix, toScaleMatrix } from "../../src/helpers/matrix.helper.ts";
import { renderScene } from "../../src/helpers/render.helper.ts";
import { buildGeometry, buildMesh, buildSquare } from "../builders/clump.builder.ts";
import { moveTo } from "../builders/matrix.builder.ts";
import { AHEAD, buildPart, buildScene, buildSceneMaterial } from "../builders/scene.builder.ts";
import { listDrawn, readPixel } from "../builders/target.builder.ts";
import { buildFlatImage, buildImage, buildTexture } from "../builders/texture.builder.ts";



const CLEAR: TRgba = [0, 0, 0, 0];
const WHITE: TRgba = [255, 255, 255, 255];

/**
 * @description
 * The client's light with a red sun that shines along -y, on what faces the camera
 */
const RED_SUN: ILights = { ambient: { red: 1, green: 1, blue: 1 }, sun: { color: { red: 1, green: 0, blue: 0 }, direction: { x: 0, y: 1, z: 0 } } };

/**
 * @description
 * The normals of a square that faces the camera
 */
const FACING = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]] as const;

/**
 * @description
 * The texture coordinates of a square, with the top left texel at its top left corner in the picture
 */
const WHOLE = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;

describe("renderScene", () => {
  it("should give a picture of 256 by 256 that is cleared to the background color when nothing is drawn", () => {
    const picture = renderScene(buildScene([]), 0x336699CC);

    expect(picture.width).toBe(256);
    expect(picture.height).toBe(256);
    expect(picture.pixels).toHaveLength(256 * 256 * 4);
    expect(listDrawn(picture, [0x33, 0x66, 0x99, 0xCC])).toEqual([]);
  });

  it("should draw a square where the camera sees it: the east on the left, and a unit a pixel at 256 units", () => {
    const picture = renderScene(buildScene([buildPart(buildSquare(2))]), 0);
    const drawn = listDrawn(picture, CLEAR);

    // The corners land on the columns and the rows 126 and 130: the top and the left edge are drawn, the others are not.
    expect(drawn).toHaveLength(16);
    expect(drawn[0]).toEqual([126, 126]);
    expect(drawn[15]).toEqual([129, 129]);
    expect(readPixel(picture, 127, 128)).toEqual(WHITE);
  });

  it("should put the east of the world on the left of the picture and the sky at its top", () => {
    const east = renderScene(buildScene([buildPart(buildSquare(2), undefined, moveTo(100, -256, 50))]), 0);
    const sky = renderScene(buildScene([buildPart(buildSquare(2), undefined, moveTo(0, -256, 150))]), 0);

    expect(listDrawn(east, CLEAR)[0]).toEqual([26, 126]);
    expect(listDrawn(sky, CLEAR)[0]).toEqual([126, 26]);
  });

  it("should draw a thing smaller the further it stands", () => {
    const picture = renderScene(buildScene([buildPart(buildSquare(1), undefined, moveTo(0, -128, 50)), buildPart(buildSquare(1), undefined, moveTo(0, -2, 50))]), 0);

    // At 128 units a unit is two pixels, and at 2 units a square of 2 fills the picture.
    expect(listDrawn(renderScene(buildScene([buildPart(buildSquare(1), undefined, moveTo(0, -128, 50))]), 0), CLEAR)).toHaveLength(16);
    expect(listDrawn(picture, CLEAR)).toHaveLength(256 * 256);
  });

  it("should draw nothing of what stands behind the camera or beyond its far plane", () => {
    const picture = renderScene(buildScene([buildPart(buildSquare(2), undefined, moveTo(0, 10, 50)), buildPart(buildSquare(2), undefined, moveTo(0, -301, 50))]), 0);

    expect(listDrawn(picture, CLEAR)).toEqual([]);
  });

  describe("light", () => {
    it("should light a vertex by its normal and the sun, and its material", () => {
      const material = buildSceneMaterial({ ambient: 0.25, diffuse: 0.5 });
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { normals: FACING }), [material])], { lights: RED_SUN }), 0);

      // Red: 0.25 of the ambient light and 0.5 of the sun, 191.25. Green and blue: 0.25 of the ambient light, 63.75.
      expect(readPixel(picture, 128, 128)).toEqual([191, 64, 64, 255]);
    });

    it("should not light a face that is turned away from the sun", () => {
      const away = [[0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0]] as const;
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { normals: away }), [buildSceneMaterial({ ambient: 0.25, diffuse: 0.5 })])], { lights: RED_SUN }), 0);

      expect(readPixel(picture, 128, 128)).toEqual([64, 64, 64, 255]);
    });

    it("should turn a normal with its atomic", () => {
      // Turned a quarter about z, the x axis of the atomic points north, at the camera.
      const geometry = buildGeometry({ positions: [[0, -2, 2], [0, 2, 2], [0, 2, -2], [0, -2, -2]], triangles: [[0, 1, 2], [0, 2, 3]], normals: [[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0]] });
      const matrix = multiplyMatrices(toRotationMatrix(EAxis.Z, 90), AHEAD);
      const picture = renderScene(buildScene([buildPart(geometry, [buildSceneMaterial({ ambient: 0.25, diffuse: 0.5 })], matrix)], { lights: RED_SUN }), 0);

      expect(listDrawn(picture, CLEAR)).toHaveLength(16);
      expect(readPixel(picture, 128, 128)).toEqual([191, 64, 64, 255]);
    });

    it("should bring the normals of a stretched atomic back to a length of 1", () => {
      const matrix = multiplyMatrices(toScaleMatrix({ x: 1, y: 4, z: 1 }), AHEAD);
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { normals: FACING }), [buildSceneMaterial({ ambient: 0.25, diffuse: 0.5 })], matrix)], { lights: RED_SUN }), 0);

      expect(readPixel(picture, 128, 128)).toEqual([191, 64, 64, 255]);
    });

    it("should leave the normals of an atomic that is stretched by less than a tenth of the square as they come out", () => {
      const matrix = multiplyMatrices(toScaleMatrix({ x: 1, y: 1.04, z: 1 }), AHEAD);
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { normals: FACING }), [buildSceneMaterial({ ambient: 0.25, diffuse: 0.5 })], matrix)], { lights: RED_SUN }), 0);

      // The normal comes out 1 / 1.04 long: 0.25 + 0.5 / 1.04 is 0.7308, and 186.3 of 255.
      expect(readPixel(picture, 128, 128)).toEqual([186, 64, 64, 255]);
    });

    it("should turn the normals by the matrix itself when nothing undoes it", () => {
      const flat = { ...AHEAD, right: { x: 0, y: 0, z: 0 }, up: { x: 0, y: 2, z: 0 } };
      const geometry = buildGeometry({ positions: [[0, 0, 2], [0, 0, -2], [0, 0, 0]], triangles: [[0, 1, 2]], normals: [[0, 1, 0], [0, 1, 0], [0, 1, 0]] });

      expect(() => renderScene(buildScene([buildPart(geometry, undefined, flat)], { lights: RED_SUN }), 0)).not.toThrow();
    });

    it("should not shade a geometry whose flags say it has no normals", () => {
      const geometry = { ...buildSquare(2, { normals: FACING }), flags: EGeometryFlag.POSITIONS | EGeometryFlag.LIGHT };
      const picture = renderScene(buildScene([buildPart(geometry, [buildSceneMaterial({ ambient: 0.25, diffuse: 0.5 })])], { lights: RED_SUN }), 0);

      expect(readPixel(picture, 128, 128)).toEqual([64, 64, 64, 255]);
    });

    it("should draw the highlight of a material on a geometry that is lit, and none on one that is not", () => {
      const slope = [-0.5, 0.5, Math.SQRT1_2] as const;
      const material = buildSceneMaterial({ ambient: 0.4, diffuse: 0, highlight: { strength: 0.2, power: 30 } });
      const lit = renderScene(buildScene([buildPart(buildSquare(2, { normals: [slope, slope, slope, slope] }), [material])]), 0);
      const unlit = renderScene(buildScene([buildPart(buildSquare(2, { flags: 0, normals: [slope, slope, slope, slope], colors: [[9, 9, 9, 255], [9, 9, 9, 255], [9, 9, 9, 255], [9, 9, 9, 255]] }), [material])]), 0);

      // 0.4 of the client's light with three quarters more is 178.5, and the highlight adds 0.2 * 0.65, which is 33.15.
      expect(readPixel(lit, 128, 128)).toEqual([212, 212, 212, 255]);
      expect(readPixel(unlit, 128, 128)).toEqual([9, 9, 9, 255]);
    });

    it("should lay the reflection of a material over it, read by the normals or by the second set of texture coordinates", () => {
      const halves = buildTexture([buildImage(2, [[200, 0, 0, 255], [0, 200, 0, 255]])], { filterMode: EFilterMode.LINEAR_MIP_NEAREST });
      const added: ISceneReflection = { kind: EReflection.ADDED, texture: halves, strength: 0.5, scale: [1, 1], slide: [0.75, 0] };
      const blended: ISceneReflection = { ...added, kind: EReflection.BLENDED, slide: [0, 0] };
      const draw = (reflection: ISceneReflection, geometry = buildSquare(2, { normals: FACING, coordinates: WHOLE, secondCoordinates: WHOLE })): ReadonlyArray<ReadonlyArray<number>> => {
        const picture = renderScene(buildScene([buildPart(geometry, [buildSceneMaterial({ ambient: 0.2, reflection })])]), 0);

        return [readPixel(picture, 126, 128), readPixel(picture, 129, 128)];
      };

      // A face that looks at the viewer reads what is added to it at the slide alone: in the right half throughout.
      expect(draw(added)).toEqual([[51, 151, 51, 255], [51, 151, 51, 255]]);
      expect(draw(blended)).toEqual([[126, 26, 26, 255], [26, 126, 26, 255]]);

      // Without normals, or without a second set, there is nothing to read the picture by.
      expect(draw(added, buildSquare(2))).toEqual([[51, 51, 51, 255], [51, 51, 51, 255]]);
      expect(draw(blended, buildSquare(2, { coordinates: WHOLE }))).toEqual([[51, 51, 51, 255], [51, 51, 51, 255]]);
    });

    it("should lay a reflection over a geometry with nothing to light it, which is black below it", () => {
      const reflection: ISceneReflection = { kind: EReflection.ADDED, texture: buildTexture([buildFlatImage(1, [200, 100, 50, 255])]), strength: 0.5, scale: [1, 1], slide: [0, 0] };
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { flags: 0, normals: FACING }), [buildSceneMaterial({ reflection })])]), 0);

      expect(readPixel(picture, 128, 128)).toEqual([100, 50, 25, 255]);
    });

    it("should show the vertex colors of a geometry that is not lit, found evenly between its corners", () => {
      const colors: ReadonlyArray<TRgba> = [[255, 0, 0, 255], [0, 0, 0, 255], [0, 0, 0, 255], [255, 0, 0, 255]];
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { flags: 0, colors }))]), 0);

      // The left corners are red and the right ones black: four pixels across, a quarter less red each.
      expect([126, 127, 128, 129].map(column => readPixel(picture, column, 126))).toEqual([[255, 0, 0, 255], [191, 0, 0, 255], [128, 0, 0, 255], [64, 0, 0, 255]]);
    });

    it("should draw a geometry black that is not lit and has no vertex colors", () => {
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { flags: 0 }))]), 0x00FF00FF);

      expect(readPixel(picture, 128, 128)).toEqual([0, 0, 0, 255]);
    });
  });

  describe("textures", () => {
    it("should multiply a mesh by the texture of its material, read by the first set of texture coordinates", () => {
      const texture = buildTexture([buildImage(2, [[255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255], [255, 255, 0, 255]])], { filterMode: EFilterMode.LINEAR_MIP_NEAREST });
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { coordinates: WHOLE }), [buildSceneMaterial({ texture })])]), 0);

      expect(readPixel(picture, 126, 126)).toEqual([255, 0, 0, 255]);
      expect(readPixel(picture, 129, 126)).toEqual([0, 255, 0, 255]);
      expect(readPixel(picture, 126, 129)).toEqual([0, 0, 255, 255]);
      expect(readPixel(picture, 129, 129)).toEqual([255, 255, 0, 255]);
    });

    it("should not read the texture of a material on a geometry without texture coordinates", () => {
      const texture = buildTexture([buildFlatImage(1, [255, 0, 0, 255])]);
      const picture = renderScene(buildScene([buildPart(buildSquare(2), [buildSceneMaterial({ texture })])]), 0);

      expect(readPixel(picture, 128, 128)).toEqual(WHITE);
    });

    it("should blend a mesh whose texture the game takes to have alpha, and drop what the alpha test fails", () => {
      const texture = buildTexture([buildImage(2, [[255, 0, 0, 128], [255, 0, 0, 1], [255, 0, 0, 128], [255, 0, 0, 1]])], { filterMode: EFilterMode.LINEAR_MIP_NEAREST, hasAlpha: true });
      const part = buildPart(buildSquare(2, { coordinates: WHOLE }), [buildSceneMaterial({ texture })]);
      const object = renderScene(buildScene([part]), 0x0000FFFF);
      const vehicle = renderScene(buildScene([part], { alphaReference: 1 }), 0x0000FFFF);

      expect(readPixel(object, 126, 126)).toEqual([128, 0, 127, 191]);
      expect(readPixel(object, 129, 126)).toEqual([1, 0, 254, 254]);
      expect(readPixel(vehicle, 126, 126)).toEqual([128, 0, 127, 191]);
      expect(readPixel(vehicle, 129, 126)).toEqual([0, 0, 255, 255]);
    });

    it("should draw a mesh solid whose texture the game does not take to have alpha, whatever alpha its texels have", () => {
      const texture = buildTexture([buildFlatImage(1, [255, 0, 0, 128])]);
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { coordinates: WHOLE }), [buildSceneMaterial({ texture })])]), 0x0000FFFF);

      expect(readPixel(picture, 128, 128)).toEqual([255, 0, 0, 128]);
    });

    it("should take the alpha alone of the texture of a geometry with nothing to light it", () => {
      const texture = buildTexture([buildFlatImage(1, [255, 0, 0, 128])], { hasAlpha: true });
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { flags: 0, coordinates: WHOLE }), [buildSceneMaterial({ texture })])]), 0x00FF00FF);

      // Black, blended by half over green: 255 * 127 / 255 of the green is left.
      expect(readPixel(picture, 128, 128)).toEqual([0, 127, 0, 191]);
    });

    it("should not read a texture without alpha on a geometry with nothing to light it", () => {
      const texture = buildTexture([buildFlatImage(1, [255, 0, 0, 128])]);
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { flags: 0, coordinates: WHOLE }), [buildSceneMaterial({ texture })])]), 0x00FF00FF);

      expect(readPixel(picture, 128, 128)).toEqual([0, 0, 0, 255]);
    });
  });

  describe("alpha", () => {
    it("should blend a mesh whose material is not opaque", () => {
      const glass = buildSceneMaterial({ color: { red: 255, green: 0, blue: 0, alpha: 128 } });
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { flags: EGeometryFlag.LIGHT | EGeometryFlag.MODULATE }), [glass])]), 0x0000FFFF);

      expect(readPixel(picture, 128, 128)).toEqual([128, 0, 127, 191]);
    });

    it("should not blend by the alpha of a material that does not tint its geometry, though it turns blending on", () => {
      const glass = buildSceneMaterial({ color: { red: 255, green: 0, blue: 0, alpha: 128 } });
      const picture = renderScene(buildScene([buildPart(buildSquare(2), [glass])]), 0x0000FFFF);

      expect(readPixel(picture, 128, 128)).toEqual(WHITE);
    });

    it("should blend a mesh that has a vertex color that is not opaque", () => {
      const colors: ReadonlyArray<TRgba> = [[255, 0, 0, 128], [255, 0, 0, 128], [255, 0, 0, 128], [255, 0, 0, 128]];
      const picture = renderScene(buildScene([buildPart(buildSquare(2, { flags: 0, colors }))]), 0x0000FFFF);

      expect(readPixel(picture, 128, 128)).toEqual([128, 0, 127, 191]);
    });

    it("should blend a mesh for a vertex it does not use, when the vertex lies among those it uses", () => {
      const solid: TRgba = [255, 0, 0, 255];
      const clear: TRgba = [0, 0, 0, 0];
      const geometry = buildGeometry({
        positions: [[2, 0, 2], [-2, 0, 2], [0, 0, 0], [-2, 0, -2], [2, 0, -2], [2, 0, 2], [0, 0, 0]],
        colors: [solid, solid, clear, solid, solid, solid, clear],
        flags: 0,
        meshes: [buildMesh(0, [0, 1, 3]), buildMesh(0, [5, 3, 4])],
      });
      const picture = renderScene(buildScene([buildPart(geometry)], { alphaReference: 255 }), 0x0000FFFF);

      // The first mesh uses the vertices 0, 1 and 3, and vertex 2 between them is clear: it is blended, and at a threshold
      // of 255 the alpha test drops all of it. The second uses 3, 4 and 5: vertex 6 lies past them, and it is drawn solid.
      expect(readPixel(picture, 128, 127)).toEqual([0, 0, 255, 255]);
      expect(readPixel(picture, 127, 128)).toEqual([255, 0, 0, 255]);
    });
  });

  describe("order", () => {
    it("should draw the meshes of a geometry in their order, a later one over an earlier one at the same depth", () => {
      const geometry = buildSquare(2, { meshes: [buildMesh(0, [0, 1, 2, 0, 2, 3]), buildMesh(1, [0, 1, 2])], flags: EGeometryFlag.LIGHT | EGeometryFlag.MODULATE });
      const materials = [buildSceneMaterial({ color: { red: 255, green: 0, blue: 0, alpha: 255 } }), buildSceneMaterial({ color: { red: 0, green: 255, blue: 0, alpha: 255 } })];
      const picture = renderScene(buildScene([buildPart(geometry, materials)]), 0);

      expect(readPixel(picture, 128, 127)).toEqual([0, 255, 0, 255]);
      expect(readPixel(picture, 127, 128)).toEqual([255, 0, 0, 255]);
    });

    it("should draw the atomics in their order, and keep the nearer of two whatever the order", () => {
      const red = buildSceneMaterial({ color: { red: 255, green: 0, blue: 0, alpha: 255 } });
      const tinted = buildSquare(2, { flags: EGeometryFlag.LIGHT | EGeometryFlag.MODULATE });
      const near = buildPart(tinted, [red], moveTo(0, -128, 50));
      const far = buildPart(buildSquare(8));

      expect(readPixel(renderScene(buildScene([near, far]), 0), 128, 128)).toEqual([255, 0, 0, 255]);
      expect(readPixel(renderScene(buildScene([far, near]), 0), 128, 128)).toEqual([255, 0, 0, 255]);
      expect(readPixel(renderScene(buildScene([far, buildPart(tinted, [red])]), 0), 128, 128)).toEqual([255, 0, 0, 255]);
      expect(readPixel(renderScene(buildScene([buildPart(tinted, [red]), far]), 0), 128, 128)).toEqual(WHITE);
    });

    it("should hide what is drawn behind a blended mesh after it", () => {
      const glass = buildSceneMaterial({ color: { red: 255, green: 0, blue: 0, alpha: 128 } });
      const pane = buildPart(buildSquare(2, { flags: EGeometryFlag.LIGHT | EGeometryFlag.MODULATE }), [glass], moveTo(0, -128, 50));
      const wall = buildPart(buildSquare(8));

      expect(readPixel(renderScene(buildScene([wall, pane]), 0), 128, 128)).toEqual([255, 127, 127, 191]);
      expect(readPixel(renderScene(buildScene([pane, wall]), 0), 128, 128)).toEqual([128, 0, 0, 64]);
    });
  });

  describe("triangles", () => {
    it("should read a strip as Direct3D does, with every second triangle wound the other way", () => {
      const strip = buildGeometry({ positions: [[2, 0, 2], [-2, 0, 2], [2, 0, -2], [-2, 0, -2]], meshes: [buildMesh(0, [0, 1, 2, 3])], isStrip: true });
      const all = renderScene(buildScene([buildPart(strip)]), 0);
      const culled = renderScene(buildScene([buildPart(strip)], { cullsBackFaces: true }), 0);

      expect(listDrawn(all, CLEAR)).toHaveLength(16);

      // Both triangles run clockwise in the picture, so both are dropped.
      expect(listDrawn(culled, CLEAR)).toEqual([]);
    });

    it("should draw both triangles of a strip that faces the camera when back faces are culled", () => {
      const strip = buildGeometry({ positions: [[-2, 0, 2], [2, 0, 2], [-2, 0, -2], [2, 0, -2]], meshes: [buildMesh(0, [0, 1, 2, 3])], isStrip: true });

      expect(listDrawn(renderScene(buildScene([buildPart(strip)], { cullsBackFaces: true }), 0), CLEAR)).toHaveLength(16);
    });

    it("should draw nothing of a strip of fewer than three indices, and leave out the last indices of a list that are no triangle", () => {
      const strip = buildGeometry({ positions: [[2, 0, 2], [-2, 0, 2]], meshes: [buildMesh(0, [0, 1])], isStrip: true });
      const list = buildSquare(2, { meshes: [buildMesh(0, [0, 1, 2, 0, 2])] });

      expect(listDrawn(renderScene(buildScene([buildPart(strip)]), 0), CLEAR)).toEqual([]);
      expect(listDrawn(renderScene(buildScene([buildPart(list)]), 0), CLEAR)).toHaveLength(10);
    });

    it("should drop the triangles that face away when back faces are culled", () => {
      const front = buildGeometry({ positions: [[2, 0, 2], [-2, 0, 2], [-2, 0, -2], [2, 0, -2]], triangles: [[0, 2, 1], [0, 3, 2]] });

      expect(listDrawn(renderScene(buildScene([buildPart(buildSquare(2))], { cullsBackFaces: true }), 0), CLEAR)).toEqual([]);
      expect(listDrawn(renderScene(buildScene([buildPart(front)], { cullsBackFaces: true }), 0), CLEAR)).toHaveLength(16);
    });

    it("should leave out a mesh that names a material the atomic does not have", () => {
      const geometry = buildSquare(2, { meshes: [buildMesh(3, [0, 1, 2]), buildMesh(0, [0, 2, 3])] });

      expect(listDrawn(renderScene(buildScene([buildPart(geometry)]), 0), CLEAR)).toHaveLength(6);
    });

    it("should leave out a triangle that names a vertex the geometry does not have", () => {
      const geometry = buildSquare(2, { meshes: [buildMesh(0, [0, 1, 9, 0, 2, 3])] });
      const short = { ...buildSquare(2), positions: new Float32Array([2, 0, 2, -2, 0, 2, -2, 0, -2]) };

      expect(listDrawn(renderScene(buildScene([buildPart(geometry)]), 0), CLEAR)).toHaveLength(6);
      expect(listDrawn(renderScene(buildScene([buildPart(short)]), 0), CLEAR)).toHaveLength(10);
    });

    it("should read no texture coordinate and no color past what the geometry holds", () => {
      const texture = buildTexture([buildFlatImage(1, [255, 0, 0, 255])]);
      const geometry = { ...buildSquare(2, { coordinates: [[0, 0]], colors: [[9, 9, 9, 255]] }) };

      expect(() => renderScene(buildScene([buildPart(geometry, [buildSceneMaterial({ texture })])]), 0)).not.toThrow();
    });

    it("should read a reflection at the corner of its picture past what the second set of texture coordinates holds", () => {
      const reflection: ISceneReflection = { kind: EReflection.BLENDED, texture: buildTexture([buildFlatImage(1, [200, 100, 50, 255])]), strength: 0.5, scale: [1, 1], slide: [0, 0] };
      const geometry = buildSquare(2, { coordinates: WHOLE, secondCoordinates: [[0, 0]] });
      const picture = renderScene(buildScene([buildPart(geometry, [buildSceneMaterial({ ambient: 0.2, reflection })])]), 0);

      expect(readPixel(picture, 128, 128)).toEqual([126, 76, 51, 255]);
    });
  });
});
