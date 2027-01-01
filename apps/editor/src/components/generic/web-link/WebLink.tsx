import type { JSX, MouseEvent } from "react";

import type { IWebLinkProps } from "../../../core/types/props/web-link.props.type.ts";

import { hasNetwork } from "../../../core/app/link.helper.ts";



/**
 * @description
 * The mouse button that opens a link in a tab of its own, beside the main one: the wheel
 */
const MIDDLE_BUTTON = 1;

/**
 * @description
 * A link to a page on the web, which opens in a tab of its own.
 * With no network it opens nothing and a toast says why: a tab that fails to load says less.
 * Asked for again it says so again, in place of the toast that did and not beside it.
 * It is the one thing of the editor that needs a network, and it says so only when it is asked for.
 *
 * @param props - The web link props
 * @returns The rendered link
 */
function WebLink(props: IWebLinkProps): JSX.Element {
  const { children, onClick, onAuxClick, onFollow, ...rest } = props;

  /**
   * @description
   * Keep the link from opening when there is no network, and say so. Whoever is to know that it opens is told.
   *
   * @param event - The click that would open the link
   */
  const onOpen = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (hasNetwork()) {
      onFollow?.();
    }
    else {
      event.preventDefault();
    }
  };

  return (
    <a
      tabIndex={0}
      {...rest}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        onOpen(event);
        onClick?.(event);
      }}
      onAuxClick={(event) => {
        if (event.button === MIDDLE_BUTTON) {
          onOpen(event);
        }

        onAuxClick?.(event);
      }}
    >
      {children}
    </a>
  );
}

export default WebLink;
