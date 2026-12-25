import type { TRendererErrorCode } from "../enums/index.ts";



/**
 * @description
 * Error returned when the renderer cannot do what it is asked
 */
export class RendererError extends Error {
  override name = "RendererError";

  /**
   * @description
   * What is wrong, for code to tell one problem from another
   */
  readonly code: TRendererErrorCode;

  /**
   * @description
   * Create the error
   *
   * @param code - What is wrong
   * @param message - What is wrong, in plain words
   */
  constructor(code: TRendererErrorCode, message: string) {
    super(message);

    this.code = code;
  }
}
