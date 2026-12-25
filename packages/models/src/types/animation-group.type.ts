import type { ILineProblem } from "./line-problem.type.ts";



/**
 * @description
 * An animation group: the animations a skin walks, runs and stands with.
 * The game knows each of them by its place in the list.
 */
export interface IAnimationGroup {

  /**
   * @description
   * The name of the group, which the definition of a skin gives. The game compares it with regard to case.
   */
  readonly name: string;

  /**
   * @description
   * The name of the animation file the animations are in, without its extension
   */
  readonly fileName: string;

  /**
   * @description
   * The names of the animations, in the order of the list
   */
  readonly animations: ReadonlyArray<string>;
}

/**
 * @description
 * What the game's list of animation groups holds
 */
export interface IAnimationGroups {

  /**
   * @description
   * The groups, in the order of the file
   */
  readonly groups: ReadonlyArray<IAnimationGroup>;

  /**
   * @description
   * What is wrong with lines of the file, each of which gave less than it should
   */
  readonly problems: ReadonlyArray<ILineProblem>;
}
