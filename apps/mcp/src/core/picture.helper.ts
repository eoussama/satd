import type { IPart, IReadPicture } from "@satd/picture";



/**
 * @description
 * Make a picture so many times smaller, each pixel the mean of those it is made of
 *
 * @param picture - The picture
 * @param factor - How many of its pixels become one, across and down, in whole numbers
 * @returns The picture, which is the very one that was given for 1
 */
export function makeSmaller(picture: IReadPicture, factor: number): IReadPicture {
  if (factor <= 1) {
    return picture;
  }

  const [width, height] = [Math.floor(picture.width / factor), Math.floor(picture.height / factor)];
  const pixels = new Uint8Array(width * height * 4);
  const row = width * 4;
  const sums = new Uint32Array(row);

  for (let y = 0; y < height; y++) {
    sums.fill(0);

    for (let down = 0; down < factor; down++) {
      let from = (y * factor + down) * picture.width * 4;

      for (let to = 0; to < row; to += 4) {
        for (let across = 0; across < factor; across++, from += 4) {
          sums[to] = (sums[to] ?? 0) + (picture.pixels[from] ?? 0);
          sums[to + 1] = (sums[to + 1] ?? 0) + (picture.pixels[from + 1] ?? 0);
          sums[to + 2] = (sums[to + 2] ?? 0) + (picture.pixels[from + 2] ?? 0);
          sums[to + 3] = (sums[to + 3] ?? 0) + (picture.pixels[from + 3] ?? 0);
        }
      }
    }

    for (let at = 0; at < row; at++) {
      pixels[y * row + at] = Math.round((sums[at] ?? 0) / factor ** 2);
    }
  }

  return { width, height, pixels };
}

/**
 * @description
 * Draw a frame into a picture
 *
 * @param picture - The picture, which is changed
 * @param spot - Where the frame goes
 * @param color - Its color
 */
export function drawFrame(picture: IReadPicture, spot: IPart, color: readonly [number, number, number]): void {
  const { height, width, x: left, y: top } = spot;

  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) {
      if ((y < top + 2 || y >= top + height - 2 || x < left + 2 || x >= left + width - 2) && x < picture.width && y < picture.height) {
        picture.pixels.set(color, (y * picture.width + x) * 4);
      }
    }
  }
}

/**
 * @description
 * Lay two pictures of one size side by side, or one over the other where they are wide
 *
 * @param first - The one
 * @param second - The other
 * @param isWide - Whether they are wide, so that the other goes under the one
 * @returns Both, with a strip between them
 */
export function layTogether(first: IReadPicture, second: IReadPicture, isWide: boolean): IReadPicture {
  const [width, height] = isWide ? [first.width, first.height * 2 + 8] : [first.width * 2 + 8, first.height];
  const pixels = new Uint8Array(width * height * 4).fill(255);

  for (const [picture, left, top] of [[first, 0, 0], [second, isWide ? 0 : first.width + 8, isWide ? first.height + 8 : 0]] as const) {
    for (let row = 0; row < picture.height; row++) {
      pixels.set(picture.pixels.subarray(row * picture.width * 4, (row + 1) * picture.width * 4), ((top + row) * width + left) * 4);
    }
  }

  return { width, height, pixels };
}
