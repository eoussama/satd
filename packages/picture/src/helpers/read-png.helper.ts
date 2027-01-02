import type { IReadPicture } from "../types/index.ts";

import { PictureError } from "../errors/index.ts";
import { CHANNELS, joinBytes, PNG_SIGNATURE } from "./png.helper.ts";



/**
 * @description
 * What a pixel is in the file, by the number the header says it with
 */
const EKind = {

  /**
   * @description
   * A gray
   */
  GRAY: 0,

  /**
   * @description
   * A red, a green and a blue
   */
  COLOR: 2,

  /**
   * @description
   * A place in the list of colors
   */
  LISTED: 3,

  /**
   * @description
   * A gray and an alpha
   */
  GRAY_ALPHA: 4,

  /**
   * @description
   * A red, a green, a blue and an alpha
   */
  COLOR_ALPHA: 6,
} as const;

/**
 * @description
 * How many samples a pixel of each kind has
 */
const SAMPLES: Readonly<Record<number, number>> = { [EKind.GRAY]: 1, [EKind.COLOR]: 3, [EKind.LISTED]: 1, [EKind.GRAY_ALPHA]: 2, [EKind.COLOR_ALPHA]: 4 };

/**
 * @description
 * Where the seven turns of a picture that comes in turns begin and how far apart their pixels are: across, down, and the steps of both (Adam7)
 */
const TURNS: ReadonlyArray<readonly [x: number, y: number, across: number, down: number]> = [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]];

/**
 * @description
 * How many pixels a picture can have at most: more than four times those of the largest screen there is
 */
const MAX_PIXELS = 150_000_000;

/**
 * @description
 * What the header of the file says
 */
interface IHeader {

  /**
   * @description
   * How many pixels wide the picture is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall it is
   */
  readonly height: number;

  /**
   * @description
   * How many bits a sample takes
   */
  readonly depth: number;

  /**
   * @description
   * The number that says what the samples of a pixel are
   */
  readonly kind: number;

  /**
   * @description
   * How many samples a pixel has
   */
  readonly samples: number;

  /**
   * @description
   * Whether the picture comes in seven turns, each finer than the last
   */
  readonly isInTurns: boolean;
}

/**
 * @description
 * Check if a file says it is a PNG
 *
 * @param bytes - The file
 * @returns True if it does, false otherwise
 */
export function isPng(bytes: Uint8Array): boolean {
  return PNG_SIGNATURE.every((byte, index) => bytes[index] === byte);
}

/**
 * @description
 * Read the header
 *
 * @param data - What its chunk holds
 * @returns What it says
 * @throws {PictureError} When it says something no PNG does
 */
function readHeader(data: Uint8Array): IHeader {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);

  if (data.length < 13) {
    throw new PictureError("The PNG has no header that can be read.");
  }

  const [width, height, depth, kind, isInTurns] = [view.getUint32(0), view.getUint32(4), view.getUint8(8), view.getUint8(9), view.getUint8(12) === 1];

  if (width === 0 || height === 0 || width * height > MAX_PIXELS) {
    throw new PictureError(`The PNG says it is ${width} by ${height} pixels, which is none or too many.`);
  }

  const samples = SAMPLES[kind];

  if (samples === undefined || ![1, 2, 4, 8, 16].includes(depth)) {
    throw new PictureError("The PNG has pixels of a kind that is not known.");
  }

  return { width, height, depth, kind, samples, isInTurns };
}

/**
 * @description
 * Take the rows out of the compression. What comes out is counted on the way, so that no small file fills the memory,
 * and nothing is read behind the last of them, where some programs leave a few bytes that are no compression.
 *
 * @param compressed - What the file holds
 * @param length - How many bytes the rows take
 * @returns A promise that settles with the rows
 * @throws {PictureError} When there are fewer, or it is no compression at all
 */
async function decompress(compressed: Uint8Array<ArrayBuffer>, length: number): Promise<Uint8Array> {
  const reader = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  const rows = new Uint8Array(length);
  let filled = 0;

  try {
    while (filled < length) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      rows.set(value.subarray(0, length - filled), filled);
      filled += value.length;
    }
  }
  catch (cause) {
    throw new PictureError("The PNG is damaged.", { cause });
  }

  if (filled < length) {
    throw new PictureError("The PNG is cut off.");
  }

  await reader.cancel().catch(() => {});

  return rows;
}

/**
 * @description
 * Guess a byte by the three around it that are known, as the fifth filter does
 *
 * @param left - The one before it
 * @param up - The one over it
 * @param corner - The one before that
 * @returns The one of the three that is nearest
 */
function guess(left: number, up: number, corner: number): number {
  const sum = left + up - corner;
  const [a, b, c] = [Math.abs(sum - left), Math.abs(sum - up), Math.abs(sum - corner)];

  return a <= b && a <= c ? left : b <= c ? up : corner;
}

/**
 * @description
 * Undo the filters of rows, in place
 *
 * @param rows - The rows, each with the number of its filter in front
 * @param stride - How many bytes a row takes without that
 * @param count - How many rows there are
 * @param step - How many bytes a pixel takes, or 1 where several share one
 */
function unfilter(rows: Uint8Array, stride: number, count: number, step: number): void {
  for (let row = 0; row < count; row++) {
    const start = row * (stride + 1) + 1;
    const filter = rows[start - 1] ?? 0;

    for (let index = 0; index < (filter === 0 ? 0 : stride); index++) {
      const at = start + index;
      const left = index < step ? 0 : rows[at - step] ?? 0;
      const up = row === 0 ? 0 : rows[at - stride - 1] ?? 0;
      const corner = index < step || row === 0 ? 0 : rows[at - stride - 1 - step] ?? 0;

      rows[at] = (rows[at] ?? 0) + (filter === 1 ? left : filter === 2 ? up : filter === 3 ? (left + up) >> 1 : guess(left, up, corner));
    }
  }
}

/**
 * @description
 * What a picture has in lists beside its pixels
 */
interface ILists {

  /**
   * @description
   * The red, green and blue of each color its pixels can say by number
   */
  readonly colors: Uint8Array;

  /**
   * @description
   * The alpha of each of those, or the one color that is see-through
   */
  readonly alphas: Uint8Array;
}

/**
 * @description
 * Rows that have some of the pixels of a picture, or all of them
 */
interface IPass {

  /**
   * @description
   * Which pixel their first one is, and how many there are from one to the next, across and down
   */
  readonly turn: readonly [x: number, y: number, across: number, down: number];

  /**
   * @description
   * How many bytes each row takes, without the number of its filter
   */
  readonly stride: number;
}

/**
 * @description
 * Read the pixels of rows into a picture
 *
 * @param rows - The rows, with no filter on them anymore
 * @param header - What the header says
 * @param lists - The list of colors, and the alpha of each, or of the one color that is see-through
 * @param pixels - The picture, which is filled
 * @param pass - Which of its pixels the rows have, and how many bytes each row takes
 */
function fill(rows: Uint8Array, header: IHeader, lists: ILists, pixels: Uint8Array, pass: IPass): void {
  const { depth, height, kind, samples, width } = header;
  const { stride, turn: [left, top, across, down] } = pass;
  const most = 2 ** depth - 1;
  const read = (start: number, place: number): number => {
    if (depth >= 8) {
      return rows[start + place * depth / 8] ?? 0;
    }

    const bit = place * depth;

    return ((rows[start + (bit >> 3)] ?? 0) >> (8 - depth - (bit & 7))) & most;
  };
  // A sample of less than a byte is spread over all a byte can say, and of one of two bytes the first is the one that is seen.
  const spread = (value: number): number => depth < 8 ? Math.round(value * 255 / most) : value;
  // The one color that is see-through, where there is one: each sample of it takes two bytes, of which the one that counts is compared.
  const hasClear = (kind === EKind.GRAY || kind === EKind.COLOR) && lists.alphas.length >= samples * 2;
  const [clearRed, clearGreen, clearBlue] = hasClear ? Array.from({ length: samples }, (_, index) => lists.alphas[index * 2 + (depth === 16 ? 0 : 1)]) : [];

  for (let y = top, row = 0; y < height; y += down, row++) {
    const start = row * (stride + 1) + 1;

    // Nearly every screenshot is of these two kinds, and has millions of pixels.
    if (depth === 8 && (kind === EKind.COLOR_ALPHA || (kind === EKind.COLOR && !hasClear))) {
      for (let x = left, from = start; x < width; x += across, from += samples) {
        const at = (y * width + x) * CHANNELS;

        pixels[at] = rows[from] ?? 0;
        pixels[at + 1] = rows[from + 1] ?? 0;
        pixels[at + 2] = rows[from + 2] ?? 0;
        pixels[at + 3] = kind === EKind.COLOR_ALPHA ? rows[from + 3] ?? 0 : 255;
      }

      continue;
    }

    for (let x = left, column = 0; x < width; x += across, column++) {
      const at = (y * width + x) * CHANNELS;
      const place = column * samples;
      const first = read(start, place);
      let red = first;
      let green: number;
      let blue: number;
      let alpha: number;

      if (kind === EKind.LISTED) {
        red = lists.colors[first * 3] ?? 0;
        green = lists.colors[first * 3 + 1] ?? 0;
        blue = lists.colors[first * 3 + 2] ?? 0;
        alpha = lists.alphas[first] ?? 255;
      }
      else if (kind === EKind.COLOR || kind === EKind.COLOR_ALPHA) {
        green = read(start, place + 1);
        blue = read(start, place + 2);
        alpha = kind === EKind.COLOR_ALPHA ? read(start, place + 3) : first === clearRed && green === clearGreen && blue === clearBlue ? 0 : 255;
      }
      else {
        red = spread(first);
        green = red;
        blue = red;
        alpha = kind === EKind.GRAY_ALPHA ? read(start, place + 1) : first === clearRed ? 0 : 255;
      }

      pixels[at] = red;
      pixels[at + 1] = green;
      pixels[at + 2] = blue;
      pixels[at + 3] = alpha;
    }
  }
}

/**
 * @description
 * Read a PNG file, of any kind there is. What the file says of how its colors are meant to be shown is left aside, as the game leaves it.
 *
 * @param bytes - The file, which is not trusted
 * @returns A promise that settles with the picture
 * @throws {PictureError} When it is none, or damaged
 */
export async function decodePng(bytes: Uint8Array): Promise<IReadPicture> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts: Array<Uint8Array> = [];
  let [header, colors, alphas] = [null as IHeader | null, new Uint8Array(), new Uint8Array()];

  if (!isPng(bytes)) {
    throw new PictureError("The file is no PNG.");
  }

  for (let at = PNG_SIGNATURE.length; at + 12 <= bytes.length;) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const data = bytes.slice(at + 8, at + 8 + length);

    if (type === "IHDR") {
      header = readHeader(data);
    }
    else if (type === "PLTE") {
      colors = data;
    }
    else if (type === "tRNS") {
      alphas = data;
    }
    else if (type === "IDAT") {
      parts.push(data);
    }
    else if (type === "IEND") {
      break;
    }

    at += 12 + length;
  }

  if (header === null || parts.length === 0) {
    throw new PictureError("The PNG has no picture in it.");
  }

  const { depth, height, isInTurns, samples, width } = header;
  const bits = samples * depth;
  const turns = (isInTurns ? TURNS : [[0, 0, 1, 1] as const]).map((turn) => {
    const [columns, count] = [Math.ceil((width - turn[0]) / turn[2]), Math.ceil((height - turn[1]) / turn[3])];

    return { turn, count, stride: Math.ceil(columns * bits / 8) };
  }).filter(({ count, stride }) => count > 0 && stride > 0);
  const rows = await decompress(joinBytes(parts), turns.reduce((sum, { count, stride }) => sum + count * (stride + 1), 0));
  const pixels = new Uint8Array(width * height * CHANNELS);
  let start = 0;

  for (const { count, stride, turn } of turns) {
    const own = rows.subarray(start, start + count * (stride + 1));

    unfilter(own, stride, count, Math.max(1, bits >> 3));
    fill(own, header, { colors, alphas }, pixels, { turn, stride });
    start += own.length;
  }

  return { width, height, pixels };
}
