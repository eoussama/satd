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
   * What is wrong, in plain words, without the place of the problem
   */
  readonly reason: string;

  /**
   * @description
   * Where in the bytes of the file the problem is, or null when it is not at one place
   */
  readonly offset: TNullable<number>;

  /**
   * @description
   * The chunks the problem is in, from the outermost to the innermost, such as the clump, geometry 2 and material 0.
   * It is empty for a file that is not made of chunks, and for a problem with a file as a whole.
   */
  readonly chunks: ReadonlyArray<string>;

  /**
   * @description
   * Create the error, with a message that tells what is wrong, then the chunks the problem is in when it is in one,
   * then its place in the bytes when it has one
   *
   * @param code - What is wrong
   * @param reason - What is wrong, in plain words
   * @param offset - Where in the bytes of the file the problem is, if it is at one place
   * @param chunks - The chunks the problem is in, from the outermost to the innermost
   */
  constructor(code: TModelFileErrorCode, reason: string, offset: TNullable<number> = null, chunks: ReadonlyArray<string> = []) {
    const inside = chunks.length === 0 ? "" : `, in ${chunks.join(", ")}`;
    const at = offset === null ? "" : `, at byte ${offset}`;

    super(`${reason}${inside}${at}`);

    this.code = code;
    this.reason = reason;
    this.offset = offset;
    this.chunks = chunks;
  }
}
