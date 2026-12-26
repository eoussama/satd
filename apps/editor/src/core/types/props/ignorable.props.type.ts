import type { TNullable } from "@eoussama/core";

import type { ITextDrawsProps } from "./textdraws.props.type.ts";



/**
 * @description
 * Props of a row of the properties that knows its own fields, and is told whether the game ignores them where it stands
 */
export interface IIgnorableProps extends ITextDrawsProps {

  /**
   * @description
   * Why the game ignores the property for what is selected, or null or nothing when it reads it
   */
  ignored?: TNullable<string>;
}
