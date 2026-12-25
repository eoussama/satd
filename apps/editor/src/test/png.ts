/*
 * The way back from a PNG file for the tests: the least of a decoder that reads what the editor writes, so that what is
 * tested is every pixel of the file and not that a file was written. It draws on nothing of a page, for the end-to-end tests to use it too.
 */

/**
 * @description
 * A picture as a test reads it back from its file
 */
export interface ITestPicture {

  /**
   * @description
   * How many pixels wide it is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall it is
   */
  readonly height: number;

  /**
   * @description
   * Its pixels row by row from the top left, 4 bytes each: red, green, blue and alpha
   */
  readonly pixels: Uint8Array;

  /**
   * @description
   * What the chunks of the file are, in order
   */
  readonly chunks: ReadonlyArray<string>;
}

/**
 * @description
 * Read a PNG file of 8 bits a channel with an alpha, whose rows are written as they are or as how they differ from the one over them
 *
 * @param file - The bytes of the file
 * @param inflate - Takes the compression of the rows off
 * @returns A promise that settles with the picture
 */
export async function readPng(file: Uint8Array, inflate: (bytes: Uint8Array<ArrayBuffer>) => Promise<Uint8Array>): Promise<ITestPicture> {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const chunks: Array<string> = [];
  const data: Array<number> = [];

  if (view.getUint32(0) !== 0x89504E47 || view.getUint32(4) !== 0x0D0A1A0A) {
    throw new Error("The file does not start as a PNG file does");
  }

  for (let at = 8; at < file.length; at += view.getUint32(at) + 12) {
    const type = String.fromCharCode(...file.subarray(at + 4, at + 8));

    chunks.push(type);

    if (type === "IDAT") {
      for (const byte of file.subarray(at + 8, at + 8 + view.getUint32(at))) {
        data.push(byte);
      }
    }
  }

  const [width, height] = [view.getUint32(16), view.getUint32(20)];
  const rows = await inflate(Uint8Array.from(data));
  const stride = width * 4;
  const pixels = new Uint8Array(stride * height);

  if (view.getUint8(24) !== 8 || view.getUint8(25) !== 6 || rows.length !== (stride + 1) * height) {
    throw new Error("The file is not one the editor writes");
  }

  for (let y = 0; y < height; y++) {
    const filter = rows[y * (stride + 1)];

    if (filter !== 0 && filter !== 2) {
      throw new Error(`A row is written with the filter ${filter}`);
    }

    for (let index = 0; index < stride; index++) {
      const over = filter === 2 && y > 0 ? pixels[(y - 1) * stride + index] ?? 0 : 0;

      pixels[y * stride + index] = (rows[y * (stride + 1) + 1 + index] ?? 0) + over;
    }
  }

  return { width, height, pixels, chunks };
}

/**
 * @description
 * Take the compression of a PNG file off with what the environment of the tests has for it
 *
 * @param bytes - The compressed bytes
 * @returns A promise that settles with the bytes as they were
 */
export async function inflate(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const { readable, writable } = new DecompressionStream("deflate");
  const writer = writable.getWriter();
  const reader = readable.getReader();
  const parts: Array<number> = [];

  void writer.write(bytes).then(async () => writer.close());

  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    for (const byte of part.value) {
      parts.push(byte);
    }
  }

  return Uint8Array.from(parts);
}
