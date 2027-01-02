import type { TLinkForm } from "../enums/index.ts";



/**
 * @description
 * A screen as a link carries it: packed, and not yet looked into
 */
export interface IPackedScreen {

  /**
   * @description
   * How it is packed
   */
  readonly form: TLinkForm;

  /**
   * @description
   * What it is packed into
   */
  readonly bytes: Uint8Array<ArrayBuffer>;
}
