import type { TNullable } from "@eoussama/core";
import type { ReactNode } from "react";



/**
 * @description
 * Props of the PropertySection component
 */
export interface IPropertySectionProps {

  /**
   * @description
   * What the section is called
   */
  title: string;

  /**
   * @description
   * Why the game ignores everything in the section for what is selected, or null or nothing when it reads some of it
   */
  ignored?: TNullable<string>;

  /**
   * @description
   * The rows of the section
   */
  children: ReactNode;
}
