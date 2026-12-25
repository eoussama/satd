import type { ReactNode } from "react";



/**
 * @description
 * Props of the WebLink component
 */
export interface IWebLinkProps {

  /**
   * @description
   * Where the link goes, on the web
   */
  href: string;

  /**
   * @description
   * What the link is styled with. Nothing unless given.
   */
  className?: string;

  /**
   * @description
   * What the link says
   */
  children: ReactNode;
}
