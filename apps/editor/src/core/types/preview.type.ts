import type { TNullable } from "@eoussama/core";
import type { IGameProblem } from "@satd/game";
import type { IPicture } from "@satd/raster";

import type { TPreviewLack } from "../enums/preview-lack.enum.ts";



/**
 * @description
 * What rendering the model preview of a TextDraw came to: its picture, or why there is none,
 * and what of it is not as it would be with every file at hand
 */
export interface IPreviewAnswer {

  /**
   * @description
   * The picture as the game's client renders it, 256 pixels wide and tall, or null when there is none
   */
  readonly picture: TNullable<IPicture>;

  /**
   * @description
   * Why there is no picture, or null when there is one
   */
  readonly lack: TNullable<TPreviewLack>;

  /**
   * @description
   * What to tell the user of it, each in a sentence or two: why there is no picture, or what of the picture
   * is not what the user may expect. It is empty when the picture is the model as the game shows it.
   */
  readonly reasons: ReadonlyArray<string>;

  /**
   * @description
   * What is wrong with files of the game that could not be read on the way, as when the browser no longer has one it kept.
   * It is not there when all of them could.
   */
  readonly unreadable?: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * What the definition files of the user's game call its models, in a form that crosses from the worker to the page quickly:
 * there are close to fifteen thousand
 */
export interface IModelNames {

  /**
   * @description
   * The numbers of the models
   */
  readonly ids: Int32Array;

  /**
   * @description
   * The name of each model as its definition gives it, in the order of the numbers, with a line break after each but the last
   */
  readonly names: string;
}

/**
 * @description
 * What there is to say of a model preview that was rendered or could not be, for whoever does not draw its picture
 */
export interface IPreviewNote {

  /**
   * @description
   * The model number it is of
   */
  readonly model: number;

  /**
   * @description
   * Why there is no picture, or null when there is one
   */
  readonly lack: TNullable<TPreviewLack>;

  /**
   * @description
   * What to tell the user of it, each in a sentence or two
   */
  readonly reasons: ReadonlyArray<string>;
}
