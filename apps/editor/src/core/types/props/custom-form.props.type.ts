import type { TNullable } from "@eoussama/core";

import type { ICustomEntry } from "../custom.type.ts";



/**
 * @description
 * Props of the CustomForm component
 */
export interface ICustomFormProps {

  /**
   * @description
   * The custom model that is given files, or null to add another one
   */
  entry: TNullable<ICustomEntry>;

  /**
   * @description
   * Called once the model was taken in, and when the giving of files is given up
   */
  onDone: () => void;
}
