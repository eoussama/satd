import type { TNullable } from "@eoussama/core";
import type { ReactNode } from "react";



/**
 * @description
 * Props of the PropertyPart component
 */
export interface IPropertyPartProps {

  /**
   * @description
   * Why the game ignores the property for what is selected, or null when it reads it
   */
  ignored: TNullable<string>;

  /**
   * @description
   * The field of the property
   */
  children: ReactNode;
}
