import type { IPreview } from "@satd/model";
import type { ICollisionBounds, IGeometry } from "@satd/models";

import type { IPreviewSubject } from "../../src/types/model-table.type.ts";
import type { TRgba } from "../builders/texture.builder.ts";

import { EFilterMode } from "@satd/assets";
import { EAtomicFlag, EGeometryFlag, EModelKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { MAX_CUSTOM_COLLISION_SIZE } from "../../src/consts/place.const.ts";
import { EAxis } from "../../src/enums/axis.enum.ts";
import { EPreviewKind } from "../../src/enums/preview-kind.enum.ts";
import { EPreviewProblem } from "../../src/enums/preview-problem.enum.ts";
import { toRotationMatrix, transformPoint } from "../../src/helpers/matrix.helper.ts";
import { buildObjectParts, findCustomSphere } from "../../src/helpers/object.helper.ts";
import { renderScene } from "../../src/helpers/render.helper.ts";
import { buildAtomic, buildClump, buildFrame, buildGeometry, buildMaterial, buildMesh, buildSquare, buildTexturedMaterial } from "../builders/clump.builder.ts";
import { buildClump as buildClumpDefinition, buildObject, buildWeapon } from "../builders/definition.builder.ts";
import { moveTo, toList } from "../builders/matrix.builder.ts";
import { buildScene } from "../builders/scene.builder.ts";
import { buildCollisionBytes, buildSource } from "../builders/source.builder.ts";
import { listDrawn, readPixel } from "../builders/target.builder.ts";
import { buildImage, buildTexture } from "../builders/texture.builder.ts";



const ORIGIN = { x: 0, y: 0, z: 0 };

/**
 * @description
 * Build what a preview shows: no rotation and a zoom of 1, unless told otherwise
 *
 * @param values - What differs from that
 * @returns The preview
 */
function buildPreview(values: Partial<IPreview> = {}): IPreview {
  return { model: 1337, rotation: ORIGIN, zoom: 1, vehicleColors: [-1, -1], ...values };
}

/**
 * @description
 * Build what the client draws for an object
 *
 * @param definition - The definition of the object
 * @returns The subject
 */
function buildSubject(definition: IPreviewSubject["definition"]): IPreviewSubject {
  return { kind: EPreviewKind.OBJECT, model: definition?.id ?? 18631, definition };
}

/**
 * @description
 * Build a cube of 4 units a side around the origin, with a material for each face: the faces toward +y, -y, +x, -x,
 * +z and -z, in that order. Each face has the texture coordinates of a whole texture, from its top left corner
 * as the camera sees the face when it is turned to it.
 *
 * @param materials - The six materials
 * @returns The geometry
 */
function buildCube(materials: IGeometry["materials"]): IGeometry {
  const faces: ReadonlyArray<ReadonlyArray<readonly [number, number, number]>> = [
    [[2, 2, 2], [-2, 2, 2], [-2, 2, -2], [2, 2, -2]],
    [[-2, -2, 2], [2, -2, 2], [2, -2, -2], [-2, -2, -2]],
    [[2, -2, 2], [2, 2, 2], [2, 2, -2], [2, -2, -2]],
    [[-2, 2, 2], [-2, -2, 2], [-2, -2, -2], [-2, 2, -2]],
    [[2, -2, 2], [-2, -2, 2], [-2, 2, 2], [2, 2, 2]],
    [[2, 2, -2], [-2, 2, -2], [-2, -2, -2], [2, -2, -2]],
  ];

  return buildGeometry({
    positions: faces.flat(),
    coordinates: faces.flatMap(() => [[0, 0], [1, 0], [1, 1], [0, 1]] as const),
    meshes: faces.map((_, face) => buildMesh(face, [0, 1, 2, 0, 2, 3].map(corner => face * 4 + corner))),
    flags: EGeometryFlag.LIGHT | EGeometryFlag.MODULATE,
    materials,
  });
}

/**
 * @description
 * A material of one opaque color
 *
 * @param red - Its red
 * @param green - Its green
 * @param blue - Its blue
 * @returns The material
 */
function paint(red: number, green: number, blue: number): IGeometry["materials"][number] {
  return buildMaterial({ color: { red, green, blue, alpha: 255 } });
}

describe("findCustomSphere", () => {
  const clump = buildClump([buildFrame("sign")], [buildSquare(1)]);

  it("should give the sphere a model file carries for the client", () => {
    expect(findCustomSphere({ ...clump, customCollision: buildCollisionBytes({ center: [1, 0, -2], radius: 4 }) })).toMatchObject({ center: { x: 1, y: 0, z: -2 }, radius: 4 });
  });

  it("should give nothing for a file that carries none, or none the client takes", () => {
    for (const customCollision of [null, new Uint8Array(0), buildCollisionBytes({ radius: 4, tag: "COLL" })]) {
      expect(findCustomSphere({ ...clump, customCollision })).toBeNull();
    }
  });
});

describe("buildObjectParts", () => {
  describe("an object", () => {
    it("should draw the atomic of the file where the client puts it, without the frame its file gave it", () => {
      const geometry = buildSquare(1);
      const clump = buildClump([buildFrame("crate", null, moveTo(9, 9, 9))], [geometry]);
      const { parts, issues } = buildObjectParts(buildSubject(buildObject(1337)), buildPreview(), buildSource(clump, { bounds: { format: "COL3", name: "crate", modelId: 0, min: ORIGIN, max: ORIGIN, center: { x: 0.5, y: 0.2, z: 1 }, radius: 2 } }));

      expect(issues).toEqual([]);
      expect(parts).toHaveLength(1);
      expect(parts[0]?.geometry).toBe(geometry);

      // "Where an object stands" in docs/models.md: the place is (-0.5, -4.6, 49).
      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([-0.5, -4.6, 49]);
    });

    it("should turn the object about its own origin by the rotation of the preview", () => {
      const clump = buildClump([buildFrame("crate")], [buildSquare(1)]);
      const { parts } = buildObjectParts(buildSubject(buildObject(1337)), buildPreview({ rotation: { x: 0, y: 0, z: 90 } }), buildSource(clump));

      expect(toList(transformPoint({ x: 0, y: 1, z: 0 }, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([-1, -0.1, 50]);
    });

    it("should stand an object with no collision data a tenth of a unit away, times the zoom", () => {
      const clump = buildClump([buildFrame("crate")], [buildSquare(1)]);
      const { parts } = buildObjectParts(buildSubject(buildObject(1337)), buildPreview({ zoom: 40 }), buildSource(clump));

      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -4, 50]);
    });

    it("should take the first atomic of the file whose frame is not that of a damaged version", () => {
      const whole = buildSquare(1);
      const clump = buildClump([buildFrame("root"), buildFrame("fence_dam", 0), buildFrame("fence", 0), buildFrame("fence_l0", 0)], [buildSquare(2), whole, buildSquare(3)], [buildAtomic(1, 0), buildAtomic(2, 1), buildAtomic(3, 2)]);
      const { parts, issues } = buildObjectParts(buildSubject(buildObject(1337)), buildPreview(), buildSource(clump));

      expect(parts.map(part => part.geometry)).toEqual([whole]);
      expect(issues).toEqual([]);
    });

    it("should draw the atomic of an object whatever its flags", () => {
      const clump = buildClump([buildFrame("crate")], [buildSquare(1)], [buildAtomic(0, 0, EAtomicFlag.COLLISION_TEST)]);

      expect(buildObjectParts(buildSubject(buildObject(1337)), buildPreview(), buildSource(clump)).parts).toHaveLength(1);
    });

    it("should draw an atomic whose frame the clump does not have", () => {
      const clump = buildClump([buildFrame("crate")], [buildSquare(1)], [buildAtomic(7, 0)]);

      expect(buildObjectParts(buildSubject(buildObject(1337)), buildPreview(), buildSource(clump)).parts).toHaveLength(1);
    });

    it("should draw nothing of a file that holds a damaged version alone, and say so", () => {
      const clump = buildClump([buildFrame("fence_dam")], [buildSquare(1)]);

      expect(buildObjectParts(buildSubject(buildObject(1337, "fence")), buildPreview(), buildSource(clump))).toEqual({ parts: [], issues: [{ problem: EPreviewProblem.MISSING_PART, subject: "fence" }] });
    });

    it("should draw nothing of a file with no atomic, and say so", () => {
      const clump = buildClump([buildFrame("crate")], [], []);

      expect(buildObjectParts(buildSubject(buildObject(1337)), buildPreview(), buildSource(clump))).toEqual({ parts: [], issues: [{ problem: EPreviewProblem.MISSING_PART, subject: "crate" }] });
    });

    it("should leave out an atomic whose geometry the clump does not have, and say so", () => {
      const clump = buildClump([buildFrame("crate")], [buildSquare(1)], [buildAtomic(0, 4)]);

      expect(buildObjectParts(buildSubject(buildObject(1337)), buildPreview(), buildSource(clump))).toEqual({ parts: [], issues: [{ problem: EPreviewProblem.MISSING_PART, subject: "crate" }] });
    });

    it("should find the textures of the object in its dictionaries, and list the ones that are not there", () => {
      const wood = buildTexture([buildImage(1, [[1, 2, 3, 4]])], { name: "wood" });
      const clump = buildClump([buildFrame("crate")], [buildSquare(1, { materials: [buildTexturedMaterial("wood"), buildTexturedMaterial("nails")] })]);
      const { parts, issues } = buildObjectParts(buildSubject(buildObject(1337)), buildPreview(), buildSource(clump, { dictionaries: [[wood]] }));

      expect(parts[0]?.materials.map(material => material.texture)).toEqual([wood, null]);
      expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_TEXTURE, subject: "nails" }]);
    });

    it("should draw nothing for an object with no definition", () => {
      expect(buildObjectParts(buildSubject(null), buildPreview(), buildSource(buildClump([buildFrame("crate")], [buildSquare(1)])))).toEqual({ parts: [], issues: [] });
    });
  });

  describe("a custom object", () => {
    const clump = buildClump([buildFrame("sign")], [buildSquare(1)]);
    const BASE_BOUNDS: ICollisionBounds = { format: "COL3", name: "sign", modelId: 0, min: ORIGIN, max: ORIGIN, center: ORIGIN, radius: 2 };

    it("should go by the collision sphere its model file carries", () => {
      const source = buildSource({ ...clump, customCollision: buildCollisionBytes({ center: [1, 0, -2], radius: 4 }) });
      const { parts } = buildObjectParts(buildSubject(buildObject(-2000)), buildPreview(), source);

      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([-1, -9.1, 52]);
    });

    it("should go by the sphere of its file before that of the model it is based on", () => {
      const source = buildSource({ ...clump, customCollision: buildCollisionBytes({ radius: 4 }) }, { bounds: BASE_BOUNDS });
      const { parts } = buildObjectParts(buildSubject(buildObject(-2000)), buildPreview(), source);

      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -9.1, 50]);
    });

    it("should keep the sphere of the model it is based on when its file carries none the client takes", () => {
      const long = new Uint8Array(MAX_CUSTOM_COLLISION_SIZE + 1);

      long.set(buildCollisionBytes({ radius: 4 }));

      for (const customCollision of [null, buildCollisionBytes({ radius: 4, tag: "COL2" }), new Uint8Array(10), long]) {
        const { parts } = buildObjectParts(buildSubject(buildObject(-2000)), buildPreview(), buildSource({ ...clump, customCollision }, { bounds: BASE_BOUNDS }));

        expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -4.6, 50]);
      }
    });

    it("should take the sphere of the file only when it is written in the form of the game's own files", () => {
      const source = buildSource({ ...clump, customCollision: buildCollisionBytes({ radius: 4, tag: "COL2" }) });
      const { parts } = buildObjectParts(buildSubject(buildObject(-2000)), buildPreview(), source);

      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -0.1, 50]);
    });

    it("should not take a collision model that is longer than the client has room for, or one that cannot be read", () => {
      const long = new Uint8Array(262145);

      long.set(buildCollisionBytes({ radius: 4 }));

      for (const customCollision of [long, new Uint8Array(10)]) {
        const { parts } = buildObjectParts(buildSubject(buildObject(-2000)), buildPreview(), buildSource({ ...clump, customCollision }));

        expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -0.1, 50]);
      }
    });

    it("should not look in the model file for the sphere of an object of the game", () => {
      const source = buildSource({ ...clump, customCollision: buildCollisionBytes({ radius: 4 }) });
      const { parts } = buildObjectParts(buildSubject(buildObject(1337)), buildPreview(), source);

      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -0.1, 50]);
    });
  });

  describe("a clump that is drawn whole", () => {
    const barrel = buildSquare(1);
    const grip = buildSquare(2);
    const flash = buildSquare(3);
    const weapon = buildClump(
      [buildFrame("pistol"), buildFrame("barrel", 0, moveTo(0, 0.5, 0)), buildFrame("gunflash", 1, moveTo(0, 1, 0)), buildFrame("grip", 0, moveTo(0, 0, -0.25))],
      [flash, barrel, grip],
      [buildAtomic(2, 0), buildAtomic(1, 1), buildAtomic(3, 2)],
    );

    it("should find the flash of the muzzle without regard to case", () => {
      const loud = { ...weapon, frames: weapon.frames.map(frame => ({ ...frame, name: frame.name.toUpperCase() })) };

      expect(buildObjectParts(buildSubject(buildWeapon(346)), buildPreview(), buildSource(loud)).parts.map(part => part.geometry)).toEqual([barrel, grip]);
    });

    it("should draw every rendered atomic of a weapon in the order of the file, each placed by its frames", () => {
      const { parts, issues } = buildObjectParts(buildSubject(buildWeapon(346)), buildPreview(), buildSource(weapon));

      expect(issues).toEqual([]);
      expect(parts.map(part => part.geometry)).toEqual([barrel, grip]);

      // All weapons stand 0.6625 units away at a zoom of 1.
      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -0.1625, 50]);
      expect(toList(transformPoint(ORIGIN, parts[1]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -0.6625, 49.75]);
    });

    it("should hide the flash of the muzzle of a weapon, and not that of another clump", () => {
      expect(buildObjectParts(buildSubject(buildClumpDefinition(330)), buildPreview(), buildSource(weapon)).parts.map(part => part.geometry)).toEqual([flash, barrel, grip]);
    });

    it("should leave out an atomic that is not flagged as rendered", () => {
      const clump = { ...weapon, atomics: [buildAtomic(1, 1, EAtomicFlag.COLLISION_TEST), buildAtomic(3, 2)] };

      expect(buildObjectParts(buildSubject(buildWeapon(346)), buildPreview(), buildSource(clump)).parts.map(part => part.geometry)).toEqual([grip]);
    });

    it("should put the client's turns and move in front of the matrix the file gives the root", () => {
      const clump = buildClump([buildFrame("pistol", null, toRotationMatrix(EAxis.Z, 90)), buildFrame("barrel", 0, moveTo(1, 0, 0))], [barrel], [buildAtomic(1, 0)]);
      const { parts } = buildObjectParts(buildSubject(buildWeapon(346)), buildPreview({ zoom: 2 }), buildSource(clump));

      // The barrel is at (1, 0, 0) in the root, which the client moves to (1, -1.325, 50). The root's own quarter turn
      // comes after that: x goes to y and y to -x.
      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([1.325, 1, 50]);
    });

    it("should place an atomic whose frame the clump does not have where the client puts the clump", () => {
      const clump = buildClump([buildFrame("pistol")], [barrel], [buildAtomic(9, 0)]);
      const { parts } = buildObjectParts(buildSubject(buildWeapon(346)), buildPreview(), buildSource(clump));

      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -0.6625, 50]);
    });

    it("should stand a clump that cannot be animated 4.6 units away", () => {
      const { parts } = buildObjectParts(buildSubject(buildClumpDefinition(330)), buildPreview(), buildSource(buildClump([buildFrame("hands")], [barrel])));

      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -4.6, 50]);
    });

    it("should stand a clump that can be animated by its collision model, and draw it whole", () => {
      const definition = { kind: EModelKind.ANIMATED_CLUMP, id: 2873, modelName: "gate", dictionaryName: "gate", animationFile: null, drawDistance: 100, flags: 0 } as const;
      const clump = buildClump([buildFrame("gate"), buildFrame("left", 0), buildFrame("right", 0)], [barrel, grip], [buildAtomic(1, 0), buildAtomic(2, 1)]);
      const source = buildSource(clump, { bounds: { format: "COL3", name: "gate", modelId: 0, min: ORIGIN, max: ORIGIN, center: ORIGIN, radius: 4 } });
      const { parts } = buildObjectParts(buildSubject(definition), buildPreview(), source);

      expect(parts.map(part => part.geometry)).toEqual([barrel, grip]);
      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -9.1, 50]);
    });

    it("should draw a weapon only while it stands nearer than its draw distance", () => {
      // A draw distance of 50 is reached at a zoom of 75.47: 0.6625 * 75 is 49.69, and 0.6625 * 76 is 50.35.
      expect(buildObjectParts(buildSubject(buildWeapon(346, 50)), buildPreview({ zoom: 75 }), buildSource(weapon)).parts).toHaveLength(2);
      expect(buildObjectParts(buildSubject(buildWeapon(346, 50)), buildPreview({ zoom: 76 }), buildSource(weapon))).toEqual({ parts: [], issues: [] });
    });

    it("should say that a clump with no atomic to draw shows nothing", () => {
      const clump = buildClump([buildFrame("pistol"), buildFrame("gunflash", 0)], [flash], [buildAtomic(1, 0)]);

      expect(buildObjectParts(buildSubject(buildWeapon(346)), buildPreview(), buildSource(clump))).toEqual({ parts: [], issues: [{ problem: EPreviewProblem.MISSING_PART, subject: "pistol" }] });
    });
  });

  describe("the placeholder", () => {
    it("should be turned half a turn about z, whatever the rotation of the preview", () => {
      const clump = buildClump([buildFrame("nomodel")], [buildSquare(1)]);
      const subject: IPreviewSubject = { kind: EPreviewKind.OBJECT, model: 18631, definition: buildObject(18631) };
      const turned = buildObjectParts(subject, buildPreview({ rotation: { x: 10, y: 20, z: 45 } }), buildSource(clump));
      const plain = buildObjectParts(subject, buildPreview(), buildSource(clump));

      expect(turned).toEqual(plain);
      expect(toList(transformPoint({ x: 1, y: 2, z: 3 }, plain.parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([-1, -2.1, 53]);
    });
  });

  describe("a cube with a texture", () => {
    const stripes = buildTexture([buildImage(2, [[255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255], [255, 255, 0, 255]])], { name: "stripes", filterMode: EFilterMode.LINEAR_MIP_NEAREST });
    const cube = buildCube([buildTexturedMaterial("stripes"), paint(1, 1, 1), paint(0, 255, 255), paint(255, 0, 255), paint(9, 9, 9), paint(8, 8, 8)]);
    const clump = buildClump([buildFrame("cube")], [cube]);

    /**
     * @description
     * Render the cube 258 units away, so that the face turned to the camera is 256 units away and a unit is one pixel on it
     *
     * @param rotation - The rotation of the preview
     * @returns The picture
     */
    function render(rotation: IPreview["rotation"]): ReturnType<typeof renderScene> {
      const { parts } = buildObjectParts(buildSubject(buildObject(1337)), buildPreview({ zoom: 2580, rotation }), buildSource(clump, { dictionaries: [[stripes]] }));

      return renderScene(buildScene(parts), 0);
    }

    it("should show the face that is turned to the camera, with its texture upright, and hide the others behind it", () => {
      const picture = render(ORIGIN);
      const clear: TRgba = [0, 0, 0, 0];

      // The face covers the columns and the rows 126 to 129, and its two texels each way cover two pixels each.
      expect(listDrawn(picture, clear)).toHaveLength(16);
      expect(readPixel(picture, 127, 127)).toEqual([255, 0, 0, 255]);
      expect(readPixel(picture, 129, 127)).toEqual([0, 255, 0, 255]);
      expect(readPixel(picture, 127, 129)).toEqual([0, 0, 255, 255]);
      expect(readPixel(picture, 129, 129)).toEqual([255, 255, 0, 255]);
    });

    it("should give a pixel on the edge two faces share to the face that is drawn later, at the same depth", () => {
      const picture = render(ORIGIN);

      // The top of the cube and its side toward +x lean away from the camera, and each covers the centers of the pixels
      // along the edge it shares with the near face. Their meshes come after that of the near face.
      expect(readPixel(picture, 128, 126)).toEqual([9, 9, 9, 255]);
      expect(readPixel(picture, 126, 128)).toEqual([0, 255, 255, 255]);
    });

    it("should show the face toward +x when the cube is turned a quarter about z", () => {
      // A positive turn about z takes +x round to where +y was: toward the camera.
      expect(readPixel(render({ x: 0, y: 0, z: 90 }), 128, 128)).toEqual([0, 255, 255, 255]);
      expect(readPixel(render({ x: 0, y: 0, z: -90 }), 128, 128)).toEqual([255, 0, 255, 255]);
    });

    it("should show the top of the cube for a negative x, and its underside for a positive one", () => {
      expect(readPixel(render({ x: -90, y: 0, z: 0 }), 128, 128)).toEqual([9, 9, 9, 255]);
      expect(readPixel(render({ x: 90, y: 0, z: 0 }), 128, 128)).toEqual([8, 8, 8, 255]);
    });

    it("should show the far face from inside when the camera stands in the cube", () => {
      const { parts } = buildObjectParts(buildSubject(buildObject(1337)), buildPreview({ zoom: 10 }), buildSource(clump, { dictionaries: [[stripes]] }));
      const picture = renderScene(buildScene(parts), 0);

      // The cube stands a unit away and reaches two units each way: the camera sees the inside of its far face.
      expect(readPixel(picture, 128, 128)).toEqual([1, 1, 1, 255]);
    });
  });
});
