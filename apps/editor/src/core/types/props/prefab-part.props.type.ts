import type { ReactNode } from "react";



/**
 * @description
 * The props of a part of the picker for prefabs
 */
export interface IPrefabPartProps {

  /**
   * @description
   * What the part is called
   */
  title: string;

  /**
   * @description
   * What is in it
   */
  children: ReactNode;
}
