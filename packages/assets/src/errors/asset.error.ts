import type { TNullable } from "@eoussama/core";

import type { TAssetErrorCode } from "../enums/index.ts";



/**
 * @description
 * Error returned when a game file cannot be read, or a texture cannot be decoded
 */
export class AssetError extends Error {
  override name = "AssetError";

  /**
   * @description
   * What is wrong, for code to tell one problem from another
   */
  readonly code: TAssetErrorCode;

  /**
   * @description
   * Where in the bytes of the file the problem is, or null when it is not at one place
   */
  readonly offset: TNullable<number>;

  /**
   * @description
   * Create the error, with a message that ends with the place of the problem when it has one
   *
   * @param code - What is wrong
   * @param message - What is wrong, in plain words
   * @param offset - Where in the bytes of the file the problem is, if it is at one place
   */
  constructor(code: TAssetErrorCode, message: string, offset: TNullable<number> = null) {
    super(offset === null ? message : `${message}, at byte ${offset}`);

    this.code = code;
    this.offset = offset;
  }
}
