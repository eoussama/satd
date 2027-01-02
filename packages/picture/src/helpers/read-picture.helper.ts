import type { IReadPicture } from "../types/index.ts";

import { tryCatchSync } from "@eoussama/core";
import { decode } from "jpeg-js";
import { PictureError } from "../errors/index.ts";
import { decodePng, isPng } from "./read-png.helper.ts";
import { readOrientation, turnPicture } from "./turn.helper.ts";



/**
 * @description
 * What the files of other kinds of pictures start with, for it to be said what one is that is not read
 */
const OTHERS: ReadonlyArray<readonly [kind: string, start: string, from: number]> = [["GIF", "GIF8", 0], ["BMP", "BM", 0], ["WebP", "WEBP", 8], ["AVIF", "ftypavif", 4]];

/**
 * @description
 * How much memory reading a JPEG may take, in megabytes, which that of a picture of 100 million pixels does not
 */
const MAX_MEMORY = 1024;

/**
 * @description
 * Read a file as a picture, by what it holds and not by what it is called: a PNG, as the client and most tools save a screenshot, or a JPEG,
 * which is turned as the camera says it was held
 *
 * @param bytes - The file, which is not trusted
 * @returns A promise that settles with the picture
 * @throws {PictureError} When it is another kind of file, or damaged
 */
export async function readPicture(bytes: Uint8Array): Promise<IReadPicture> {
  if (isPng(bytes)) {
    return decodePng(bytes);
  }

  if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) {
    const [kind] = OTHERS.find(([, start, from]) => String.fromCharCode(...bytes.subarray(from, from + start.length)) === start) ?? ["file of another kind"];

    throw new PictureError(`It is a ${kind}. Save it as a PNG or a JPEG.`);
  }

  const [error, picture] = tryCatchSync<Error, Omit<IReadPicture, "pixels"> & { readonly data: Uint8Array; readonly exifBuffer?: ArrayBuffer | Uint8Array }>(() => decode(bytes, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: MAX_MEMORY }));

  if (error !== null) {
    throw new PictureError("The JPEG is damaged.", { cause: error });
  }

  // One byte of what stands before the list is left in front of it.
  const exif = picture.exifBuffer === undefined ? null : new Uint8Array(picture.exifBuffer).subarray(1);

  return turnPicture({ width: picture.width, height: picture.height, pixels: new Uint8Array(picture.data) }, exif === null ? 1 : readOrientation(exif));
}
