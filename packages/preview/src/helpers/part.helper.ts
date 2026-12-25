import type { IGeometry, IMaterial, IMatrix } from "@satd/models";

import type { IModelTexture, IPreviewIssue, ISceneMaterial, IScenePart } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

import { EPreviewProblem } from "../enums/index.ts";
import { toNameKey } from "./table.helper.ts";
import { findModelTexture } from "./texture.helper.ts";



/**
 * @description
 * Give what a mesh is drawn with for a material of a model file: its color, its two shares of the light,
 * and the texture it names, found in the model's dictionaries. A material whose texture is in none of them
 * is drawn without one.
 *
 * @param material - The material, as the model file holds it
 * @param dictionaries - The textures of the model's dictionaries, in the order the game looks in them
 * @returns The material as a mesh is drawn with it
 */
export function toSceneMaterial(material: IMaterial, dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>): ISceneMaterial {
  return {
    color: material.color,
    ambient: material.ambient,
    diffuse: material.diffuse,
    texture: isDefined(material.texture) ? findModelTexture(dictionaries, material.texture.name) : null,
    highlight: null,
    reflection: null,
  };
}

/**
 * @description
 * Give an atomic as it is drawn: a geometry as its file has it, put in the world by a matrix
 *
 * @param geometry - The geometry
 * @param matrix - Where its vertices stand in the world
 * @param dictionaries - The textures of the model's dictionaries, in the order the game looks in them
 * @returns The atomic
 */
export function toScenePart(geometry: IGeometry, matrix: IMatrix, dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>): IScenePart {
  return { geometry, positions: geometry.positions, normals: geometry.normals, matrix, materials: geometry.materials.map(material => toSceneMaterial(material, dictionaries)) };
}

/**
 * @description
 * List the textures the materials of some geometries name that none of the model's dictionaries has,
 * each once, by the name the first material gives it. The texture of a highlight and the picture of a reflection
 * count for a vehicle alone: nothing else is drawn with either.
 *
 * @param geometries - The geometries that are drawn
 * @param dictionaries - The textures of the model's dictionaries, in the order the game looks in them
 * @param isVehicle - Whether the geometries are those of a vehicle
 * @returns One issue for each texture that was not found
 */
export function listMissingTextures(geometries: ReadonlyArray<IGeometry>, dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>, isVehicle: boolean = false): ReadonlyArray<IPreviewIssue> {
  const missing = new Map<string, string>();
  const names = geometries.flatMap(geometry => geometry.materials).flatMap(({ texture, highlight, environmentMap }) => {
    return [texture?.name, ...isVehicle ? [highlight?.strength === 0 ? null : highlight?.textureName, environmentMap?.texture?.name] : []];
  });

  for (const name of names) {
    if (isDefined(name) && !missing.has(toNameKey(name)) && isNil(findModelTexture(dictionaries, name))) {
      missing.set(toNameKey(name), name);
    }
  }

  return [...missing.values()].map(subject => ({ problem: EPreviewProblem.MISSING_TEXTURE, subject }));
}
