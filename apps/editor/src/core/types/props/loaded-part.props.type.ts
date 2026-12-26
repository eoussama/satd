import type { ComponentType } from "react";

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
}
