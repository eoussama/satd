import type { TColor } from "@satd/model";



/**
 * @description
 * What tells the screens a project can begin with from one another
 */
export type TTemplateId = "dialog" | "inventory" | "login" | "phone" | "scoreboard" | "shop" | "speedometer" | "stats";

/**
 * @description
 * A screen a project can begin with. What it is called and what is said of it is up to whoever offers it.
 */
export interface ITemplate {

  /**
   * @description
   * What tells it from the others, which the names of its TextDraws begin with
   */
  readonly id: TTemplateId;

  /**
   * @description
   * The screen, in the text language
   */
  readonly sheet: string;

  /**
   * @description
   * The colors it is offered in, the one it is written in first
   */
  readonly colors: readonly [first: TColor, ...others: ReadonlyArray<TColor>];

  /**
   * @description
   * The name of the picture of San Andreas it looks well over
   */
  readonly scene: string;

  /**
   * @description
   * What the functions of its Pawn code are named after
   */
  readonly functionName: string;
}
