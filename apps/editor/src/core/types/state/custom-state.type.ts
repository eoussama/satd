import type { ICustomEntry, ICustomStatus } from "../custom.type.ts";



/**
 * @description
 * The state of the custom models of the project being edited. They are part of the project, as its target screen is,
 * and giving or taking one is no step of the history.
 */
export interface ICustomState {

  /**
   * @description
   * The custom models, from the lowest number up
   */
  customs: ReadonlyArray<ICustomEntry>;

  /**
   * @description
   * How each stands in this browser, by its number. One that was not looked for yet is not there.
   */
  statuses: ReadonlyMap<number, ICustomStatus>;

  /**
   * @description
   * Take the custom models of another project
   *
   * @param customs - The custom models
   */
  open: (customs: ReadonlyArray<ICustomEntry>) => void;

  /**
   * @description
   * Take a custom model in, in place of the one the project has under its number if there is one
   *
   * @param custom - The custom model
   */
  put: (custom: ICustomEntry) => void;

  /**
   * @description
   * Let go of a custom model
   *
   * @param model - Its number
   */
  remove: (model: number) => void;

  /**
   * @description
   * Take how the custom models stand in this browser
   *
   * @param statuses - How each stands
   */
  settle: (statuses: ReadonlyArray<ICustomStatus>) => void;
}
