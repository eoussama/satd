import type { ICopy } from "@satd/model";



/**
 * @description
 * Props of the GroupIcon component
 */
export interface IGroupIconProps {

  /**
   * @description
   * What the group says of the prefab it is a copy of, for one that is
   */
  copy?: ICopy;

  /**
   * @description
   * Classes for the icon, such as its size
   */
  className?: string;
}
