import type { IReadPicture } from "../types/index.ts";



/**
 * @description
 * The number a camera says under how the picture lies in the file
 */
const ORIENTATION = 0x0112;

/**
 * @description
 * How many bytes an entry of the list a camera writes takes
 */
const ENTRY = 12;

/**
 * @description
 * Read how a picture lies in its file, as the camera says: a phone that is held upright writes it lying on its side, and every viewer turns it
 *
 * @param exif - What the file says of the camera, from the list of it on, which is not trusted
 * @returns A number from 1 to 8, which is 1 for a picture that lies as it is seen
 */
export function readOrientation(exif: Uint8Array): number {
  const view = new DataView(exif.buffer, exif.byteOffset, exif.byteLength);

  if (exif.length < 10) {
    return 1;
  }

  const isLittle = view.getUint8(0) === 0x49;
  const from = view.getUint32(4, isLittle);
  const count = from + 2 <= exif.length ? view.getUint16(from, isLittle) : 0;

  for (let at = from + 2, left = count; left > 0 && at + ENTRY <= exif.length; at += ENTRY, left--) {
    if (view.getUint16(at, isLittle) === ORIENTATION) {
      const value = view.getUint16(at + 8, isLittle);

      return value >= 1 && value <= 8 ? value : 1;
    }
  }

  return 1;
}

/**
 * @description
 * Turn a picture to how it is seen
 *
 * @param picture - The picture, as it lies in its file
 * @param orientation - How it lies there, from 1 to 8
 * @returns The picture as it is seen, which is the very one where it lies like that
 */
export function turnPicture(picture: IReadPicture, orientation: number): IReadPicture {
  if (orientation === 1) {
    return picture;
  }

  const { height, width } = picture;
  const isOnSide = orientation > 4;
  const [across, down] = isOnSide ? [height, width] : [width, height];
  // Which side of the file is the left one that is seen, and which the upper one.
  const [isRightFirst, isLowFirst] = [[2, 3, 7, 8].includes(orientation), [3, 4, 6, 7].includes(orientation)];
  const [from, to] = [new Uint32Array(picture.pixels.slice().buffer), new Uint32Array(across * down)];

  for (let y = 0; y < down; y++) {
    for (let x = 0; x < across; x++) {
      const [left, top] = isOnSide ? [y, x] : [x, y];

      to[y * across + x] = from[(isLowFirst ? height - 1 - top : top) * width + (isRightFirst ? width - 1 - left : left)] ?? 0;
    }
  }

  return { width: across, height: down, pixels: new Uint8Array(to.buffer) };
}
