import type { IVector3 } from "@satd/model";

import type { TCollisionFormat } from "../enums/index.ts";



/**
 * @description
 * The bounds of a collision model: the box and the sphere the game keeps around a model.
 * The preview camera goes by the sphere to decide how far away to stand, and the game grows the sphere
 * of a vehicle by its box.
 */
export interface ICollisionBounds {

  /**
   * @description
   * The form the collision model is written in
   */
  readonly format: TCollisionFormat;

  /**
   * @description
   * The name of the model the collision model belongs to.
   * The game finds the model by this name, without regard to the case of the letters a to z.
   */
  readonly name: string;

  /**
   * @description
   * The model number the collision model carries. The game goes by it only when the model of that number has the name.
   */
  readonly modelId: number;

  /**
   * @description
   * The least corner of the box
   */
  readonly min: IVector3;

  /**
   * @description
   * The greatest corner of the box
   */
  readonly max: IVector3;

  /**
   * @description
   * The center of the sphere
   */
  readonly center: IVector3;

  /**
   * @description
   * The radius of the sphere
   */
  readonly radius: number;
}
