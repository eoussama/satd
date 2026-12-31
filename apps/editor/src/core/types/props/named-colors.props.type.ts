import type { IFoundColor } from "../reading.type.ts";



/**
 * @description
 * Props of the NamedColors component
 */
export interface INamedColorsProps {

  /**
   * @description
   * The colors the code has a name for, in the order it defines them
   */
  colors: ReadonlyArray<IFoundColor>;
}
