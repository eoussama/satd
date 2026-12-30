import type { IMemberKey } from "@satd/model";



/**
 * @description
 * Props of the NameProperty component
 */
export interface INamePropertyProps {

  /**
   * @description
   * The selected TextDraw or group, which is renamed in the field. A name is given to one.
   */
  unit: IMemberKey;

  /**
   * @description
   * The name it has
   */
  name: string;
}
