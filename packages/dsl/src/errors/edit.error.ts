import type { TSheetEditErrorCode } from "../enums/index.ts";



/**
 * @description
 * Error returned when an edit cannot be written into a sheet
 */
export class SheetEditError extends Error {
  override name = "SheetEditError";

  /**
   * @description
   * What is wrong with the edit, for code to tell one problem from another
   */
  readonly code: TSheetEditErrorCode;

  /**
   * @description
   * The place of the edit among the edits that were given, from 0
   */
  readonly index: number;

  /**
   * @description
   * Create the error
   *
   * @param code - What is wrong with the edit
   * @param index - The place of the edit among the edits that were given
   * @param message - What is wrong, in plain words
   */
  constructor(code: TSheetEditErrorCode, index: number, message: string) {
    super(message);

    this.code = code;
    this.index = index;
  }
}
