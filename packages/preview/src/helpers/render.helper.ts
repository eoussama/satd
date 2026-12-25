import type { TNullable } from "@eoussama/core";
import type { IColorChannels, IVector3, TColor } from "@satd/model";
import type { IGeometry, IMatrix, IMesh } from "@satd/models";
import type { IPicture } from "@satd/raster";

import type { IDrawState, IScene, ISceneMaterial, IScenePart, ITarget, IVertex } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EGeometryFlag } from "@satd/models";
import { BYTES_PER_PIXEL, CHANNEL_MAX } from "@satd/raster";

import { toClipPoint } from "./camera.helper.ts";
import { lightVertex, shineVertex } from "./light.helper.ts";
import { invertMatrix, transformPoint, transformVector } from "./matrix.helper.ts";
import { reflectVertex } from "./reflection.helper.ts";
import { createTarget, toPicture } from "./target.helper.ts";
import { drawTriangle } from "./triangle.helper.ts";



/**
 * @description
 * The least and the most the square of the length of an axis of a matrix can be before the engine has Direct3D
 * bring the normals back to a length of 1
 */
const UNSCALED: readonly [number, number] = [0.9, 1.1];

/**
 * @description
 * Where a vertex that reflects nothing reads a reflection: nowhere, since a pixel that would divide by 0 has none
 */
const NOT_REFLECTED = [0, 0, 0] as const;

/**
 * @description
 * Read three floats of a list as a vector
 *
 * @param values - The list, three floats a vector
 * @param index - Which vector to read
 * @returns The vector, with 0 for what the list does not hold
 */
function readVector(values: Float32Array, index: number): IVector3 {
  const [x = 0, y = 0, z = 0] = values.subarray(index * 3, index * 3 + 3);

  return { x, y, z };
}

/**
 * @description
 * Give what turns the normals of a part into the game's world, the way Direct3D turns them: by the matrix
 * that undoes the part's own, laid on its side, so that a normal stays square to its face under a stretch.
 * The engine has Direct3D bring the normals back to a length of 1 when an axis of the matrix is stretched
 * by more than a tenth of its square, as the axes of a wheel are.
 * See "Wheels" in docs/models.md.
 *
 * @param matrix - Where the vertices of the part stand in the world
 * @returns What turns one normal of the part
 */
function toNormalTransform(matrix: IMatrix): (normal: IVector3) => IVector3 {
  const inverse = invertMatrix(matrix);
  const [least, most] = UNSCALED;
  const isScaled = [matrix.right, matrix.up, matrix.at].some((axis) => {
    const square = axis.x * axis.x + axis.y * axis.y + axis.z * axis.z;

    return square > most || square < least;
  });

  return (normal) => {
    const turned = isNil(inverse)
      ? transformVector(normal, matrix)
      : {
          x: normal.x * inverse.right.x + normal.y * inverse.right.y + normal.z * inverse.right.z,
          y: normal.x * inverse.up.x + normal.y * inverse.up.y + normal.z * inverse.up.z,
          z: normal.x * inverse.at.x + normal.y * inverse.at.y + normal.z * inverse.at.z,
        };
    const length = Math.hypot(turned.x, turned.y, turned.z);

    return isScaled && length > 0 ? { x: turned.x / length, y: turned.y / length, z: turned.z / length } : turned;
  };
}

/**
 * @description
 * Tell whether a mesh has a vertex color that is not opaque. The engine asks it of the run of vertices
 * the mesh uses, from the lowest number to the highest, the ones between that it does not use included.
 * See "Alpha" in docs/models.md.
 *
 * @param mesh - The mesh
 * @param colors - The colors of the vertices of the geometry, four bytes each
 * @returns True if a vertex of the run has an alpha below 255, false otherwise
 */
function hasVertexAlpha(mesh: IMesh, colors: Uint8Array): boolean {
  let lowest = Number.POSITIVE_INFINITY;
  let highest = Number.NEGATIVE_INFINITY;

  for (const index of mesh.indices) {
    lowest = Math.min(lowest, index);
    highest = Math.max(highest, index);
  }

  for (let index = lowest; index <= highest; index++) {
    if ((colors[index * BYTES_PER_PIXEL + 3] ?? CHANNEL_MAX) !== CHANNEL_MAX) {
      return true;
    }
  }

  return false;
}

/**
 * @description
 * Decide how the graphics card is set for a mesh, the way the engine's routine for an atomic sets it.
 * A mesh reads its material's texture when the geometry has texture coordinates. It is blended when its material
 * is not opaque, when one of its vertex colors is not, or when its texture is one the game takes to have alpha.
 * A geometry with nothing to light it, neither lights nor vertex colors, is drawn black: its texture then counts
 * for its alpha alone, and only when it has some. A reflection is laid over either.
 * See "Light", "Alpha" and "Reflections" in docs/models.md.
 *
 * @param scene - What is drawn
 * @param geometry - The geometry of the mesh
 * @param mesh - The mesh
 * @param material - What the mesh is drawn with
 * @returns How the graphics card is set while the mesh is drawn
 */
function toDrawState(scene: IScene, geometry: IGeometry, mesh: IMesh, material: ISceneMaterial): IDrawState {
  const { alphaReference, cullsBackFaces } = scene;
  const { flags, colors } = geometry;
  const { reflection } = material;
  const texture = (flags & (EGeometryFlag.TEXTURED | EGeometryFlag.TEXTURED2)) !== 0 ? material.texture : null;
  const hasColors = (flags & EGeometryFlag.PRELIT) !== 0 && isDefined(colors);

  if ((flags & EGeometryFlag.LIGHT) === 0 && !hasColors) {
    return texture?.hasAlpha === true
      ? { texture, reflection, isBlended: true, alphaReference, cullsBackFaces }
      : { texture: null, reflection, isBlended: false, alphaReference, cullsBackFaces };
  }

  const isBlended = material.color.alpha !== CHANNEL_MAX || (hasColors && hasVertexAlpha(mesh, colors)) || texture?.hasAlpha === true;

  return { texture, reflection, isBlended, alphaReference, cullsBackFaces };
}

/**
 * @description
 * List the triangles of a mesh, each as the numbers of its three vertices.
 * Every three indices of a list are a triangle. The indices of a strip are one strip, as Direct3D reads it:
 * each index makes a triangle with the two before it, and every second triangle is wound the other way,
 * so that all of them face the same side.
 * See "The split into meshes" in docs/models.md.
 *
 * @param indices - The indices of the mesh
 * @param isStrip - Whether the mesh is a strip
 * @returns The triangles, in the order they are drawn
 */
function listTriangles(indices: Uint16Array, isStrip: boolean): ReadonlyArray<readonly [number, number, number]> {
  const count = isStrip ? Math.max(indices.length - 2, 0) : Math.floor(indices.length / 3);

  return Array.from({ length: count }, (_, triangle) => {
    const start = isStrip ? triangle : triangle * 3;
    const [first = 0, second = 0, third = 0] = indices.subarray(start, start + 3);

    return isStrip && triangle % 2 === 1 ? [first, third, second] : [first, second, third];
  });
}

/**
 * @description
 * Draw one atomic: each of its meshes in the order of the geometry, each triangle of a mesh in the order of its indices.
 * A vertex is placed by the matrix of the atomic, lit once for each mesh that uses it, since the light a vertex gives back
 * depends on the material, and handed to the graphics card with the first set of texture coordinates and with where it reads
 * what it reflects.
 * A mesh that names a material the geometry does not have is left out, and so is a triangle that names a vertex
 * the geometry does not have.
 *
 * @param target - What the model is rendered into
 * @param scene - What is drawn
 * @param part - The atomic
 */
function drawPart(target: ITarget, scene: IScene, part: IScenePart): void {
  const { geometry, positions, normals, matrix, materials } = part;
  const { flags, colors, textureCoordinates: [coordinates, others], isStrip } = geometry;
  const count = Math.min(geometry.vertexCount, Math.floor(positions.length / 3));
  const points = Array.from({ length: count }, (_, index) => toClipPoint(transformPoint(readVector(positions, index), matrix)));
  const turn = toNormalTransform(matrix);
  const hasNormals = (flags & EGeometryFlag.NORMALS) !== 0 && isDefined(normals);
  const hasColors = (flags & EGeometryFlag.PRELIT) !== 0 && isDefined(colors);

  for (const mesh of geometry.meshes) {
    const material = materials[mesh.material];

    if (isNil(material)) {
      continue;
    }

    const state = toDrawState(scene, geometry, mesh, material);
    const { reflection } = material;
    const isShaded = hasNormals && (isDefined(scene.lights.sun) || isDefined(material.highlight) || isDefined(reflection));
    const isShiny = (flags & EGeometryFlag.LIGHT) !== 0;
    const lit = new Map<number, TNullable<IVertex>>();
    const toVertex = (index: number): TNullable<IVertex> => {
      const point = points[index];

      if (isNil(point)) {
        return null;
      }

      const color: TNullable<IColorChannels> = hasColors
        ? { red: colors[index * 4] ?? 0, green: colors[index * 4 + 1] ?? 0, blue: colors[index * 4 + 2] ?? 0, alpha: colors[index * 4 + 3] ?? 0 }
        : null;
      const normal = isShaded ? turn(readVector(normals, index)) : null;
      const light = lightVertex(flags, material, normal, color, scene.lights);
      const second = isDefined(others) ? [others[index * 2] ?? 0, others[index * 2 + 1] ?? 0] as const : null;
      const [reflectionU, reflectionV, reflectionW] = (isDefined(reflection) ? reflectVertex(reflection, normal, second) : null) ?? NOT_REFLECTED;

      return {
        ...point,
        ...light,
        u: coordinates?.[index * 2] ?? 0,
        v: coordinates?.[index * 2 + 1] ?? 0,
        shine: isShiny ? shineVertex(material, normal) : 0,
        reflectionU,
        reflectionV,
        reflectionW,
      };
    };
    const read = (index: number): TNullable<IVertex> => {
      const vertex = lit.has(index) ? lit.get(index) : toVertex(index);

      lit.set(index, vertex ?? null);

      return vertex ?? null;
    };

    for (const [first, second, third] of listTriangles(mesh.indices, isStrip)) {
      const corners = [read(first), read(second), read(third)] as const;
      const [a, b, c] = corners;

      if (isDefined(a) && isDefined(b) && isDefined(c)) {
        drawTriangle(target, [a, b, c], state);
      }
    }
  }
}

/**
 * @description
 * Render what the client draws for a preview into the picture of 256 by 256 it keeps for the TextDraw:
 * cleared to the background color, alpha included, then each atomic in order, with one depth buffer for all.
 * Depth is tested and written for every triangle, shading is smooth, and there is no fog and no smoothing of edges.
 * It is a software renderer, so the same scene gives the same picture on every machine.
 * See docs/rendering/previews.md and "How it is drawn" in docs/models.md.
 *
 * @param scene - What is drawn
 * @param backgroundColor - The background color of the TextDraw, which the picture is cleared to
 * @returns The picture, which the painting of a display list stretches over the rectangle of the TextDraw
 */
export function renderScene(scene: IScene, backgroundColor: TColor): IPicture {
  const target = createTarget(backgroundColor);

  for (const part of scene.parts) {
    drawPart(target, scene, part);
  }

  return toPicture(target);
}
