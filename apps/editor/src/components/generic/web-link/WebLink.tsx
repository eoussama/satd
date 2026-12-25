import type { JSX, MouseEvent } from "react";

import type { IWebLinkProps } from "../../../core/types/props/web-link.props.type.ts";

import { notify } from "../../../core/toast/toast.helper.ts";



/**
 * @description
 * The mouse button that opens a link in a tab of its own, beside the main one: the wheel
 */
const MIDDLE_BUTTON = 1;

/**
 * @description
 * A link to a page on the web, which opens in a tab of its own.
 * With no network it opens nothing and a toast says why: a tab that fails to load says less.
 * It is the one thing of the editor that needs a network, and it says so only when it is asked for.
 *
 * @param props - The web link props
 * @returns The rendered link
 */
function WebLink(props: IWebLinkProps): JSX.Element {
  const { href, className, children } = props;

  /**
   * @description
   * Keep the link from opening when there is no network, and say so
   *
   * @param event - The click that would open the link
   */
  const onOpen = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (!navigator.onLine) {
      event.preventDefault();
      notify("This opens on the web, and there is no network");
    }
  };

  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={onOpen}
      onAuxClick={event => event.button === MIDDLE_BUTTON && onOpen(event)}
    >
      {children}
    </a>
  );
}

export default WebLink;
