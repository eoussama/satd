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
   * What stands right after the name, such as the mark of one of two properties in the row. Nothing unless given.
   */
  note?: ReactNode;

  /**
   * @description
   * Whether the name takes the room of the row, with what sets the property at its end, as the switch of something that is told in a few words. Not unless given.
   */
  wide?: boolean;

  /**
   * @description
   * Whether the fields are more than one line tall, so that the name stands beside the first line. Not unless given.
   */
  tall?: boolean;

  /**
   * @description
   * The fields of the property
   */
  children: ReactNode;
}
