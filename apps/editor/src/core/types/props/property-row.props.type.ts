import type { TNullable } from "@eoussama/core";
import type { ReactNode } from "react";



/**
 * @description
 * Props of the PropertyRow component
 */
export interface IPropertyRowProps {

  /**
   * @description
   * What the property is called
   */
  label: string;

  /**
   * @description
   * Why the game ignores the property for what is selected, or null or nothing when it reads it
   */
  ignored?: TNullable<string>;

  /**
   * @description
   * The fields of the property
   */
  children: ReactNode;
}
