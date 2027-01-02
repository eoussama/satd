import type { TColor } from "@satd/model";
import type { TPawnTarget } from "@satd/pawn";



/**
 * @description
 * What a template is called and what is said of it
 */
export interface ITemplateWords {

  /**
   * @description
   * What it is called
   */
  readonly title: string;

  /**
   * @description
   * What is in it, in a few words
   */
  readonly note: string;
}

/**
 * @description
 * What is chosen of a template before a project begins with it
 */
export interface ITemplateChoice {

  /**
   * @description
   * What the project is called
   */
  readonly name: string;

  /**
   * @description
   * The color it has
   */
  readonly color: TColor;

  /**
   * @description
   * The server its code is for
   */
  readonly target: TPawnTarget;
}
