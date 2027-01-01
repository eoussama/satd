import type { ComponentPropsWithRef } from "react";



/**
 * @description
 * Props of the WebLink component. Whatever else a link takes is handed on to it,
 * so that a menu can make one of its items a link to the web.
 */
export interface IWebLinkProps extends ComponentPropsWithRef<"a"> {

  /**
   * @description
   * Where the link goes, on the web
   */
  href: string;

  /**
   * @description
   * Called as the link opens, by a click or by the wheel of the mouse, and not where it does not for want of a network
   */
  onFollow?: () => void;
}
