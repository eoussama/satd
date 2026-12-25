import type { TNullable } from "@eoussama/core";
import type { IColorChannels, IVector3 } from "@satd/model";
import type { IClump, ICollisionBounds } from "@satd/models";

import type { TPreviewProblem } from "../enums/index.ts";
import type { IQuaternion } from "./quaternion.type.ts";
import type { ILightColor } from "./scene.type.ts";
import type { IModelTexture } from "./texture.type.ts";



/**
 * @description
 * What the line of a vehicle in data/handling.cfg gives a preview, each by its place in the line.
 * See "The handling line" in docs/models.md.
 */
export interface IVehicleHandling {

  /**
   * @description
   * The suspension force, the 22nd value of the line
   */
  readonly suspensionForce: number;

  /**
   * @description
   * The upper limit of the suspension, the 25th value
   */
  readonly suspensionUpperLimit: number;

  /**
   * @description
   * The lower limit of the suspension, the 26th value
   */
  readonly suspensionLowerLimit: number;

  /**
   * @description
   * The model flags, the 32nd value, which the line writes in hexadecimal
   */
  readonly modelFlags: number;

  /**
   * @description
   * The handling flags, the 33rd value, which the line writes in hexadecimal
   */
  readonly handlingFlags: number;
}

/**
 * @description
 * A key of a track of an animation: where a bone is at one moment
 */
export interface IAnimationKey {

  /**
   * @description
   * The moment of the key, in seconds from the start of the animation
   */
  readonly time: number;

  /**
   * @description
   * The rotation of the bone at that moment, as the file stores it
   */
  readonly rotation: IQuaternion;

  /**
   * @description
   * The position of the bone at that moment, or null for a key that holds a rotation alone
   */
  readonly position: TNullable<IVector3>;
}

/**
 * @description
 * A track of an animation: the keys of one bone, in the order of their moments
 */
export interface IAnimationTrack {

  /**
   * @description
   * The number of the bone the track moves, which is the one the list of the bones of a skin has.
   * A track the file gives no number moves no bone here.
   */
  readonly boneId: number;

  /**
   * @description
   * The keys of the track
   */
  readonly keys: ReadonlyArray<IAnimationKey>;
}

/**
 * @description
 * What was read from the game's files for the model of a preview. The files are named by listPreviewFiles
 * and by the definition of the model, and reading them is not done here.
 */
export interface IPreviewSource {

  /**
   * @description
   * The model file, read
   */
  readonly clump: IClump;

  /**
   * @description
   * The textures of the model's dictionaries, in the order the game looks in them, which is that of listPreviewFiles.
   * A dictionary that was not found is left out or handed in empty.
   */
  readonly dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>;

  /**
   * @description
   * The bounds of the collision model of an object, which the game keeps in its collision archives under the name
   * of the model, or null for a model with none. They are not needed for a weapon, for a vehicle, whose own
   * are in its model file, or for a skin, and a custom object falls back on those its model file carries.
   */
  readonly bounds: TNullable<ICollisionBounds>;

  /**
   * @description
   * The line of a vehicle in the handling file, by the handling name of its definition. Null for anything else.
   */
  readonly handling: TNullable<IVehicleHandling>;

  /**
   * @description
   * The idle animation of the animation group of a skin, as its tracks. Null for anything else.
   */
  readonly animation: TNullable<ReadonlyArray<IAnimationTrack>>;

  /**
   * @description
   * The table of colors a color number of a vehicle is a place in. The client carries one of 256 colors,
   * whose first 127 are those of the game's data/carcols.dat.
   */
  readonly palette: ReadonlyArray<IColorChannels>;

  /**
   * @description
   * The four color numbers the game gave the vehicle when it made it: an entry of the list its model has
   * in data/carcols.dat. Null for a model with no list, which the game gives four zeros.
   * The two colors of a preview replace the first two when both are set.
   */
  readonly paint: TNullable<ArrayLike<number>>;
}

/**
 * @description
 * What a preview takes from the state of the game at the moment the client renders it, which no file of a model holds.
 * The first three are what a line of the game's data/timecyc.dat gives for the hour and the weather,
 * with each color from 0 to 1. What the game makes of them for the thing it draws is worked out here.
 * See "Light" in docs/models.md.
 */
export interface IGameState {

  /**
   * @description
   * The ambient light of the world, which is the first color of the line. It lights an object as it is,
   * and tells how lit the place of a skin and of a vehicle is.
   */
  readonly ambient: ILightColor;

  /**
   * @description
   * The ambient light of skins and vehicles, which is the second color of the line. They get as much of it as their place is lit.
   */
  readonly entityAmbient: ILightColor;

  /**
   * @description
   * How strong the game's sun is, from 0 for none to 1 for all of it, which is the last value of the line.
   * The file the game reads on a computer holds no such value, and what the game has in its place is what its memory held.
   */
  readonly sun: number;

  /**
   * @description
   * How far the game's clock is into the night, from 0 by day to 1 by night: 1 until 6:00, from where it falls
   * to 0 by 7:00, and 0 until 20:00, from where it rises to 1 by 21:00
   */
  readonly night: number;
}

/**
 * @description
 * One thing that kept a preview from being drawn as the client draws it
 */
export interface IPreviewIssue {

  /**
   * @description
   * What it is
   */
  readonly problem: TPreviewProblem;

  /**
   * @description
   * What it is about: the name of a texture or of a frame, or a color number. Empty when it is about the whole model.
   */
  readonly subject: string;
}
