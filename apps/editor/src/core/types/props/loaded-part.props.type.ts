import type { ComponentType, JSX } from "react";

import type { IPart } from "../part.type.ts";



/**
 * @description
 * Props of the LoadedPart component
 */
export interface ILoadedPartProps<TProps> {

  /**
   * @description
   * The part of the editor to show, which is loaded unless it is there already
   */
  part: IPart<{ readonly default: ComponentType<TProps> }>;

  /**
   * @description
   * What the part is, as a sentence that says it could not be loaded starts with it, such as "The text"
   */
  what: string;

  /**
   * @description
   * What the part is given
   */
  props: TProps;

  /**
   * @description
   * What stands in the place of the part until it is there, such as a field that takes what is typed for it. It says that it is on its way unless given.
   */
  standIn?: JSX.Element;

  /**
   * @description
   * Whether what stands in is only the top of the part, as the search of a picker is, so that it is said under it that the rest is on its way.
   * It is not, unless given.
   */
  leavesRoom?: boolean;

  /**
   * @description
   * Called when the part could not be loaded, which is said in its place. What was pressed for it is not to be done anymore then, whenever it comes.
   */
  onFail?: () => void;
}
