import type { IVector3 } from "@satd/model";



/**
 * @description
 * A place and a turn in space, as RenderWare keeps one: four rows of three numbers.
 * The first three say where the axes of a thing point in the space it is placed in, and the fourth where its origin is.
 * A point p of the thing is at p.x * right + p.y * up + p.z * at + position in that space.
 */
export interface IMatrix {

  /**
   * @description
   * Where the x axis points
   */
  readonly right: IVector3;

  /**
   * @description
   * Where the y axis points
   */
  readonly up: IVector3;

  /**
   * @description
   * Where the z axis points
   */
  readonly at: IVector3;

  /**
   * @description
   * Where the origin is
   */
  readonly position: IVector3;
}
