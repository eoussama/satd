import type { TNullable } from "@eoussama/core";

import type { TModelFileErrorCode } from "../enums/index.ts";



/**
 * @description
 * Error returned when one of the files the game keeps its models in cannot be read
 */
export class ModelFileError extends Error {
  override name = "ModelFileError";

  /**
   * @description
   * What is wrong, for code to tell one problem from another
   */
  readonly code: TModelFileErrorCode;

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
  constructor(code: TModelFileErrorCode, message: string, offset: TNullable<number> = null) {
    super(offset === null ? message : `${message}, at byte ${offset}`);

    this.code = code;
    this.offset = offset;
  }
}
