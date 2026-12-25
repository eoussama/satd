import type { TRasterErrorCode } from "../enums/index.ts";



/**
 * @description
 * Error returned when a surface cannot be made, or is not one
 */
export class RasterError extends Error {
  override name = "RasterError";

  /**
   * @description
   * What is wrong, for code to tell one problem from another
   */
  readonly code: TRasterErrorCode;

  /**
   * @description
   * Create the error
   *
   * @param code - What is wrong
   * @param message - What is wrong, in plain words
   */
  constructor(code: TRasterErrorCode, message: string) {
    super(message);

    this.code = code;
  }
}
