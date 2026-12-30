import type { TNullable } from "@eoussama/core";

import type { TTabMark } from "../../enums/tab-mark.enum.ts";



/**
 * @description
 * Props of the TabItem component
 */
export interface ITabItemProps {
  /**
   * @description
   * The id of the project
   */
  id: string;

  /**
   * @description
   * What the project is called
   */
  name: string;

  /**
   * @description
   * What there is to say of the project beside its name, or null when there is nothing
   */
  mark: TNullable<TTabMark>;

  /**
   * @description
   * Whether the project is a prefab
   */
  prefab: boolean;

  /**
   * @description
   * Whether the tab is on
   */
  on: boolean;

  /**
   * @description
   * Whether the tab is pinned, which has a pin before its name and no cross
   */
  pinned: boolean;

  /**
   * @description
   * Whether it is the last of the pinned ones and others stand behind it, which a line tells apart
   */
  last: boolean;

  /**
   * @description
   * Whether the project is being read, to be shown once it is there
   */
  busy: boolean;
}
