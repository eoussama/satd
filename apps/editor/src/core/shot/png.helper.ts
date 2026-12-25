/**
 * @description
 * How many bytes a pixel takes: red, green, blue and alpha
 */
const CHANNELS = 4;

/**
 * @description
 * What a PNG file starts with
 */
const SIGNATURE: ReadonlyArray<number> = [137, 80, 78, 71, 13, 10, 26, 10];

/**
 * @description
 * What the header says after the size: 8 bits a channel, red, green, blue and alpha, and nothing out of the ordinary
 */
const FORMAT: ReadonlyArray<number> = [8, 6, 0, 0, 0];

/**
 * @description
 * The filter each row is written with: every byte as how much it differs from the one over it.
 * Most of a screen is as it is a row higher, so most of what is written is zeros, which take next to no room.
 */
const FILTER_UP = 2;

/**
 * @description
 * How many rows are handed to the compression at a time
 */
const ROWS = 128;

/**
 * @description
 * What each byte adds to the check of a chunk, worked out once (RFC 2083, "Sample CRC Code")
 */
const CHECKS: Uint32Array = Uint32Array.from({ length: 256 }, (_, byte) => {
  let check = byte;

  for (let bit = 0; bit < 8; bit++) {
    check = (check & 1) === 1 ? 0xEDB88320 ^ (check >>> 1) : check >>> 1;
  }

  return check;
});

/**
 * @description
 * Put byte sequences one after the other
 *
 * @param parts - The sequences, in order
 * @returns One array that holds them all
 */
function join(parts: ReadonlyArray<ArrayLike<number>>): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;

  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }

  return bytes;
}

/**
 * @description
 * Write a number as the four bytes a PNG file keeps one in, the highest first
 *
 * @param value - The number, from 0 to 0xFFFFFFFF
 * @returns The bytes
 */
function toBytes(value: number): Array<number> {
  return [value >>> 24, (value >>> 16) & 0xFF, (value >>> 8) & 0xFF, value & 0xFF];
}

/**
 * @description
 * Write a chunk of a PNG file: how long it is, what it is, what it holds, and the check of the last two
 *
 * @param type - The four letters that say what the chunk is
 * @param data - What the chunk holds
 * @returns The bytes of the chunk
 */
function toChunk(type: string, data: ArrayLike<number>): Uint8Array<ArrayBuffer> {
  const body = join([Array.from(type, letter => letter.charCodeAt(0)), data]);
  let check = 0xFFFFFFFF;

  for (const byte of body) {
    check = (CHECKS[(check ^ byte) & 0xFF] ?? 0) ^ (check >>> 8);
  }

  return join([toBytes(data.length), body, toBytes((check ^ 0xFFFFFFFF) >>> 0)]);
}

/**
 * @description
 * Compress the rows of a picture the way a PNG file holds them, a few at a time, so that they are never all held twice
 *
 * @param width - How many pixels wide the picture is
 * @param height - How many pixels tall the picture is
 * @param pixels - Its pixels
 * @returns A promise that settles with the compressed rows
 */
async function compress(width: number, height: number, pixels: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  const { readable, writable } = new CompressionStream("deflate");
  const stride = width * CHANNELS;

  /**
   * @description
   * Hand the rows to the compression, each after the filter it is written with
   *
   * @returns A promise that settles once it has taken them all
   */
  const write = async (): Promise<void> => {
    const writer = writable.getWriter();

    for (let top = 0; top < height; top += ROWS) {
      const count = Math.min(ROWS, height - top);
      const rows = new Uint8Array(count * (stride + 1));

      for (let row = 0; row < count; row++) {
        const [from, to] = [(top + row) * stride, row * (stride + 1)];

        rows[to] = FILTER_UP;

        for (let index = 0; index < stride; index++) {
          // Nothing lies over the first row, which counts as zeros. What is under 0 goes around, as a byte does.
          rows[to + 1 + index] = (pixels[from + index] ?? 0) - (pixels[from + index - stride] ?? 0);
        }
      }

      await writer.write(rows);
    }

    await writer.close();
  };

  /**
   * @description
   * Take what comes out of the compression
   *
   * @returns A promise that settles with all of it
   */
  const read = async (): Promise<Uint8Array<ArrayBuffer>> => {
    const reader = readable.getReader();
    const parts: Array<Uint8Array> = [];

    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      parts.push(part.value);
    }

    return join(parts);
  };

  const [compressed] = await Promise.all([read(), write()]);

  return compressed;
}

/**
 * @description
 * Write a picture as a PNG file, every pixel as it is. A canvas can write one too, and does not keep a see-through pixel:
 * it multiplies the color by the alpha as it takes the pixel, and what comes back out is only near what went in.
 *
 * @param width - How many pixels wide the picture is
 * @param height - How many pixels tall the picture is
 * @param pixels - Its pixels row by row from the top left, 4 bytes each: red, green, blue and alpha, the color not multiplied by the alpha
 * @returns A promise that settles with the bytes of the file
 */
export async function encodePng(width: number, height: number, pixels: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  return join([
    SIGNATURE,
    toChunk("IHDR", [...toBytes(width), ...toBytes(height), ...FORMAT]),
    toChunk("IDAT", await compress(width, height, pixels)),
    toChunk("IEND", []),
  ]);
}
