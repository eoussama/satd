import type { TNullable } from "@eoussama/core";
import type { IColorChannels, IVector3 } from "@satd/model";
import type { IGeometry, IMatrix } from "@satd/models";

import type { TReflection } from "../enums/index.ts";
import type { IPreviewIssue } from "./source.type.ts";
import type { IModelTexture } from "./texture.type.ts";



/**
 * @description
 * The color of a light: how much it gives of red, of green and of blue, each from 0 for none to 1 for all.
 * Lights that add up can give more than 1 together.
 */
export interface ILightColor {

  /**
   * @description
   * How much red the light gives
   */
  readonly red: number;

  /**
   * @description
   * How much green the light gives
   */
  readonly green: number;

  /**
   * @description
   * How much blue the light gives
   */
  readonly blue: number;
}

/**
 * @description
 * A light that shines from one direction on everything, as the game's sun does
 */
export interface ISun {

  /**
   * @description
   * The color of the light
   */
  readonly color: ILightColor;

  /**
   * @description
   * The direction to the light, as a vector of length 1 in the game's world
   */
  readonly direction: IVector3;
}

/**
 * @description
 * The lights a model is drawn with
 */
export interface ILights {

  /**
   * @description
   * The sum of the ambient lights of the world, which is not held to 1: the client's own white light,
   * and whatever the game's ambient light adds to it
   */
  readonly ambient: ILightColor;

  /**
   * @description
   * The game's sun, or null while it is switched off
   */
  readonly sun: TNullable<ISun>;
}

/**
 * @description
 * The highlight the game's sun leaves on a material of a vehicle, once the game has scaled it by how lit its place is.
 * A material that has one is lit by one more light than others.
 */
export interface ISceneHighlight {

  /**
   * @description
   * How bright the highlight is, from 0 to 1 for all the light gives
   */
  readonly strength: number;

  /**
   * @description
   * How sharp it is: the power its falloff is raised to
   */
  readonly power: number;
}

/**
 * @description
 * The reflection on a material of a vehicle, once the game has scaled it by how lit its place is
 */
export interface ISceneReflection {

  /**
   * @description
   * How the picture is laid over what is drawn
   */
  readonly kind: TReflection;

  /**
   * @description
   * The picture the surface reflects
   */
  readonly texture: IModelTexture;

  /**
   * @description
   * How much of the picture shows, from 0 to 1
   */
  readonly strength: number;

  /**
   * @description
   * How many times the picture fits the way a surface faces, across it and down it. It counts for a picture that is added alone.
   */
  readonly scale: readonly [number, number];

  /**
   * @description
   * How far the picture is moved from where it would be read, across it and down it
   */
  readonly slide: readonly [number, number];
}

/**
 * @description
 * A material as a mesh is drawn with it, once the game has made of the file's material what it draws
 */
export interface ISceneMaterial {

  /**
   * @description
   * The color of the material. It counts only where the geometry says that materials tint it.
   */
  readonly color: IColorChannels;

  /**
   * @description
   * How much of the ambient light the surface gives back
   */
  readonly ambient: number;

  /**
   * @description
   * How much of a directional light the surface gives back
   */
  readonly diffuse: number;

  /**
   * @description
   * The texture the material is drawn with, or null for a material that has none or whose texture was not found
   */
  readonly texture: TNullable<IModelTexture>;

  /**
   * @description
   * The highlight on the material, or null for a material without one. Only a vehicle is drawn with highlights.
   */
  readonly highlight: TNullable<ISceneHighlight>;

  /**
   * @description
   * The reflection on the material, or null for a material without one. Only a vehicle is drawn with reflections.
   */
  readonly reflection: TNullable<ISceneReflection>;
}

/**
 * @description
 * One atomic as it is drawn: a geometry, and where the game puts it
 */
export interface IScenePart {

  /**
   * @description
   * The geometry: its flags, its vertex colors, its texture coordinates and its meshes
   */
  readonly geometry: IGeometry;

  /**
   * @description
   * The place of each vertex, three floats each. They are those of the geometry, or for a skin those of its pose.
   */
  readonly positions: Float32Array;

  /**
   * @description
   * The normal of each vertex, three floats each, or null for a geometry that has none
   */
  readonly normals: TNullable<Float32Array>;

  /**
   * @description
   * Where the vertices stand in the game's world
   */
  readonly matrix: IMatrix;

  /**
   * @description
   * What each material of the geometry is drawn with, in the order of the geometry's own list
   */
  readonly materials: ReadonlyArray<ISceneMaterial>;
}

/**
 * @description
 * What the client draws for a preview, once the game has built it: the atomics in the order they are drawn,
 * the lights of the world, and how the graphics card is set for all of them
 */
export interface IScene {

  /**
   * @description
   * The atomics, in the order they are drawn. A later one is drawn over an earlier one at the same depth,
   * and one that is blended only shows what was drawn before it.
   */
  readonly parts: ReadonlyArray<IScenePart>;

  /**
   * @description
   * The lights the atomics are lit with
   */
  readonly lights: ILights;

  /**
   * @description
   * The threshold of the alpha test, from 0 to 255: 0 for an object, 1 for a vehicle and for a skin
   */
  readonly alphaReference: number;

  /**
   * @description
   * Whether a triangle that faces away from the camera is dropped
   */
  readonly cullsBackFaces: boolean;

  /**
   * @description
   * What kept it from being what the client draws, each with the result it has. None when nothing did.
   */
  readonly issues: ReadonlyArray<IPreviewIssue>;
}

/**
 * @description
 * The atomics the game builds from the model file of one kind of model, with what kept them from being
 * what the client draws
 */
export interface ISceneParts {

  /**
   * @description
   * The atomics, in the order they are drawn
   */
  readonly parts: ReadonlyArray<IScenePart>;

  /**
   * @description
   * What kept them from being what the client draws
   */
  readonly issues: ReadonlyArray<IPreviewIssue>;
}
