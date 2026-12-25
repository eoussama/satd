/**
 * @description
 * How the game lays the environment map of a material on, which it keeps in a chunk of its own
 */
export interface IReflection {

  /**
   * @description
   * The scale of the map along u
   */
  readonly scaleU: number;

  /**
   * @description
   * The scale of the map along v
   */
  readonly scaleV: number;

  /**
   * @description
   * How fast the map slides along u as the model moves
   */
  readonly slideU: number;

  /**
   * @description
   * How fast the map slides along v as the model moves
   */
  readonly slideV: number;

  /**
   * @description
   * How much of the map shows on the surface
   */
  readonly shininess: number;
}
