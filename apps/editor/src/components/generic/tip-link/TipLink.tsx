import type { JSX } from "react";

import type { ITipLinkProps } from "../../../core/types/props/tip-link.props.type.ts";

import { TIP_URL } from "../../../core/consts/about.const.ts";
import { noteTip } from "../../../core/support/tip.helper.ts";
import WebLink from "../web-link/WebLink.tsx";



/**
 * @description
 * A link to the page a tip is left on, wherever the editor has one. Who follows it is not reminded of a tip for a good while.
 *
 * @param props - The tip link props
 * @returns The rendered link
 */
function TipLink(props: ITipLinkProps): JSX.Element {
  return <WebLink {...props} href={TIP_URL} onFollow={noteTip} />;
}

export default TipLink;
