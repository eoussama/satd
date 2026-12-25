import type { TNullable } from "@eoussama/core";
import type { IColorChannels } from "@satd/model";
import type { IAnimationTrack, IClump, ICollisionBounds, IVehicleHandling } from "@satd/models";

import type { TPreviewProblem } from "../enums/index.ts";
import type { ILightColor } from "./scene.type.ts";
import type { IModelTexture } from "./texture.type.ts";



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
   * are in its model file, or for a skin. For a custom object they are those of the model it is based on,
   * which count when its own model file carries none the client takes.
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
