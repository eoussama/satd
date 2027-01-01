import type { IWebLinkProps } from "./web-link.props.type.ts";



/**
 * @description
 * Props of the TipLink component: what a link to the web takes, but for where it goes and what is done as it is followed
 */
export interface ITipLinkProps extends Omit<IWebLinkProps, "href" | "onFollow"> {}
