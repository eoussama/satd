import type { ICustomEntry } from "../custom.type.ts";



/**
 * @description
 * Props of the CustomRow component
 */
export interface ICustomRowProps {

  /**
   * @description
   * The custom model the row is for
   */
  entry: ICustomEntry;

  /**
   * @description
   * Called to give the model its files again, or others
   */
  onGive: () => void;
}
