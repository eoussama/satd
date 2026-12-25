import type { TNullable } from "@eoussama/core";
import type { IAnimationTrack, IArchiveEntry, ICollisionBounds } from "@satd/models";
import type { IModelTable, IModelTexture, IPreviewIssue, IPreviewSource, IPreviewSubject } from "@satd/preview";
import type { IPicture } from "@satd/raster";

import type { IGameFolder } from "./game-folder.type.ts";
import type { IGameProblem } from "./game-problem.type.ts";



/**
 * @description
 * What an archive of the game holds, as its directory tells it. Nothing of its files is here.
 */
export interface IGameArchive {

  /**
   * @description
   * Where each file lies in the archive, under its name with the letters a to z in capitals, a dot and its extension.
   * Of two files of one name the first is kept, since the game does not look at a later one.
   */
  readonly entries: ReadonlyMap<string, IArchiveEntry>;

  /**
   * @description
   * What kept the archive from being read, or null
   */
  readonly problem: TNullable<IGameProblem>;
}

/**
 * @description
 * The bounds of the collision models of an archive of the game, which is all a preview takes from them
 */
export interface IGameBounds {

  /**
   * @description
   * The bounds under the names of their models, with the letters a to z in capitals.
   * Those of one name are in the order the game reads them.
   */
  readonly models: ReadonlyMap<string, ReadonlyArray<ICollisionBounds>>;

  /**
   * @description
   * What could not be read of the collision files of the archive
   */
  readonly problems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * What the definition files of a game say of its model numbers, put together
 */
export interface IGameDefinitions {

  /**
   * @description
   * What each model number is, the custom models included
   */
  readonly table: IModelTable;

  /**
   * @description
   * What could not be read of the definition files, and what is wrong with a custom model
   */
  readonly problems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * What was read of a game for one model number
 */
export interface IGameModel {

  /**
   * @description
   * What the client draws for the number
   */
  readonly subject: IPreviewSubject;

  /**
   * @description
   * What it is drawn from, or null when nothing is drawn or its model file could not be read
   */
  readonly source: TNullable<IPreviewSource>;

  /**
   * @description
   * What could not be read of what it is made from
   */
  readonly problems: ReadonlyArray<IGameProblem>;

  /**
   * @description
   * What kept the colors the game gives a vehicle from being read, which matters only to a preview that sets none
   */
  readonly paintProblems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * A model preview that was rendered
 */
export interface IGamePreview {

  /**
   * @description
   * The model number the preview asks for, which is not always the one that is drawn
   */
  readonly model: number;

  /**
   * @description
   * The picture, or null when the client renders none or the model file could not be read
   */
  readonly picture: TNullable<IPicture>;

  /**
   * @description
   * What kept the picture from being what the client renders
   */
  readonly issues: ReadonlyArray<IPreviewIssue>;
}

/**
 * @description
 * What was made of the files of a game for its model previews. All of it is made again from the files,
 * so it can be let go of at any time. It is of one folder, and starts anew with another.
 */
export interface IGameModels {

  /**
   * @description
   * The folder it was read from, or null when it was made of files that were kept
   */
  readonly folder: TNullable<IGameFolder>;

  /**
   * @description
   * The directories of the archives read so far, each under the place of its archive
   */
  readonly archives: ReadonlyMap<string, IGameArchive>;

  /**
   * @description
   * What the model numbers are, or null before the definition files were read
   */
  readonly definitions: TNullable<IGameDefinitions>;

  /**
   * @description
   * The bounds of the collision models of each archive whose collision files were read so far,
   * under the place of the archive
   */
  readonly bounds: ReadonlyMap<string, IGameBounds>;

  /**
   * @description
   * The idle animations read so far, each under the name of its animation group
   */
  readonly animations: ReadonlyMap<string, ReadonlyArray<IAnimationTrack>>;

  /**
   * @description
   * The textures every vehicle shares, or null before a vehicle was read
   */
  readonly vehicleTextures: TNullable<ReadonlyArray<IModelTexture>>;

  /**
   * @description
   * The models read last, each under the number a preview asks for it by
   */
  readonly models: ReadonlyMap<number, IGameModel>;

  /**
   * @description
   * The previews rendered last, each under all that its picture depends on
   */
  readonly previews: ReadonlyMap<string, IGamePreview>;
}
