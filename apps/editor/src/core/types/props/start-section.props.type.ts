import type { ReactNode } from "react";



/**
 * @description
 * The props of a section of the start page
 */
export interface IStartSectionProps {

  /**
   * @description
   * What is in it
   */
  readonly title: string;

  /**
   * @description
   * What there is to say of that, nothing unless given
   */
  readonly note?: string;

  /**
   * @description
   * What stands at the other end of its heading, nothing unless given
   */
  readonly action?: ReactNode;

  /**
   * @description
   * What is in it
   */
  readonly children: ReactNode;
}
