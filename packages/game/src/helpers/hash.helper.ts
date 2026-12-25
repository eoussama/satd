/**
 * @description
 * How long a block is, in bytes. SHA-256 takes a message in blocks of this length.
 */
const BLOCK_SIZE = 64;

/**
 * @description
 * How many rounds a block goes through, which is also how many words it is spread into
 */
const ROUNDS = 64;

/**
 * @description
 * How many words the hash is made of, 32 bits each
 */
const STATE_WORDS = 8;

/**
 * @description
 * List the first prime numbers
 *
 * @param count - How many to list
 * @returns The primes, from 2 up
 */
function listPrimes(count: number): Array<number> {
  const primes: Array<number> = [];

  for (let candidate = 2; primes.length < count; candidate++) {
    if (primes.every(prime => candidate % prime !== 0)) {
      primes.push(candidate);
    }
  }

  return primes;
}

/**
 * @description
 * Take the first 32 bits of what follows the point of a number
 *
 * @param value - The number, which is above zero
 * @returns The bits, as an unsigned 32-bit number
 */
function toFraction(value: number): number {
  return Math.floor((value % 1) * 2 ** 32);
}

/**
 * @description
 * Lay 32-bit words out one after the other, the high byte of each first, as SHA-256 reads and writes them
 *
 * @param values - The words
 * @returns The words as bytes
 */
function toWords(values: ReadonlyArray<number>): DataView {
  const view = new DataView(new ArrayBuffer(values.length * 4));

  values.forEach((value, index) => view.setUint32(index * 4, value));

  return view;
}

/**
 * @description
 * The primes the numbers of SHA-256 are made from
 */
const PRIMES = listPrimes(ROUNDS);

/**
 * @description
 * The number each round adds: the first 32 bits of the fraction of the cube root of a prime.
 * They are worked out, not written down. A cube root would have to be thousands of units in its last place off
 * for one of them to come out as another number, so every engine makes the same ones.
 */
const ROUND_CONSTANTS = toWords(PRIMES.map(prime => toFraction(Math.cbrt(prime))));

/**
 * @description
 * What the hash starts from: the first 32 bits of the fraction of the square root of each of the first 8 primes
 */
const INITIAL_STATE: ReadonlyArray<number> = PRIMES.slice(0, STATE_WORDS).map(prime => toFraction(Math.sqrt(prime)));

/**
 * @description
 * Turn a 32-bit word around to the right: the bits that fall off its low end come back in at its high end
 *
 * @param word - The word
 * @param bits - How many bits to turn it by, from 1 to 31
 * @returns The word turned, as a signed 32-bit number
 */
function rotate(word: number, bits: number): number {
  return (word >>> bits) | (word << (32 - bits));
}

/**
 * @description
 * Take one block into the hash: spread its 16 words into 64, mix them into the eight words of the hash
 * over 64 rounds, and add the outcome to the hash
 *
 * @param state - The eight words of the hash, which are changed
 * @param words - Room for the 64 words the block is spread into
 * @param source - The bytes the block is in
 * @param offset - Where the block starts
 */
function hashBlock(state: DataView, words: DataView, source: DataView, offset: number): void {
  for (let index = 0; index < 16; index++) {
    words.setUint32(index * 4, source.getUint32(offset + index * 4));
  }

  for (let index = 16; index < ROUNDS; index++) {
    const early = words.getUint32((index - 15) * 4);
    const late = words.getUint32((index - 2) * 4);
    const first = rotate(early, 7) ^ rotate(early, 18) ^ (early >>> 3);
    const second = rotate(late, 17) ^ rotate(late, 19) ^ (late >>> 10);

    words.setUint32(index * 4, words.getUint32((index - 16) * 4) + first + words.getUint32((index - 7) * 4) + second);
  }

  // The eight working words, under the letters the standard gives them.
  let a = state.getUint32(0);
  let b = state.getUint32(4);
  let c = state.getUint32(8);
  let d = state.getUint32(12);
  let e = state.getUint32(16);
  let f = state.getUint32(20);
  let g = state.getUint32(24);
  let h = state.getUint32(28);

  for (let index = 0; index < ROUNDS; index++) {
    const choice = (e & f) ^ (~e & g);
    const majority = (a & b) ^ (a & c) ^ (b & c);
    const first = h + (rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25)) + choice + ROUND_CONSTANTS.getUint32(index * 4) + words.getUint32(index * 4);
    const second = (rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22)) + majority;

    h = g;
    g = f;
    f = e;
    e = (d + first) | 0;
    d = c;
    c = b;
    b = a;
    a = (first + second) | 0;
  }

  [a, b, c, d, e, f, g, h].forEach((word, index) => state.setUint32(index * 4, state.getUint32(index * 4) + word));
}

/**
 * @description
 * Take the SHA-256 of bytes. It is worked out here, with nothing of a browser or of Node, so it runs wherever
 * the rest does. Two files with the same hash hold the same bytes, for every purpose an editor has:
 * it tells that a file the user gave has changed, that a kept one was damaged, and one file of the game from another.
 * It is the hash the reference on the game's files gives for the stock font files.
 *
 * @param bytes - The bytes to hash
 * @returns The hash, as 64 hexadecimal digits in small letters
 */
export function hashBytes(bytes: Uint8Array): string {
  const state = toWords(INITIAL_STATE);
  const words = new DataView(new ArrayBuffer(ROUNDS * 4));
  const source = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const rest = bytes.length % BLOCK_SIZE;
  const whole = bytes.length - rest;

  for (let offset = 0; offset < whole; offset += BLOCK_SIZE) {
    hashBlock(state, words, source, offset);
  }

  // The message ends with a byte of 0x80, zeros, and its length in bits as 8 bytes, which fill the last block up.
  const tail = new Uint8Array(rest + 9 > BLOCK_SIZE ? BLOCK_SIZE * 2 : BLOCK_SIZE);
  const end = new DataView(tail.buffer);

  tail.set(bytes.subarray(whole));
  end.setUint8(rest, 0x80);
  end.setUint32(tail.length - 8, Math.floor(bytes.length / 2 ** 29));
  end.setUint32(tail.length - 4, bytes.length * 8);

  for (let offset = 0; offset < tail.length; offset += BLOCK_SIZE) {
    hashBlock(state, words, end, offset);
  }

  return Array.from({ length: STATE_WORDS }, (_, index) => state.getUint32(index * 4).toString(16).padStart(8, "0")).join("");
}
