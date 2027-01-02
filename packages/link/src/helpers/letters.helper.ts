/**
 * @description
 * How many bytes are made letters in one go: a call takes only so many values
 */
const STRETCH = 8192;

/**
 * @description
 * Write bytes in the letters, digits, - and _ that stand in a link as they are, in every browser and every chat (base64url, without the = at its end)
 *
 * @param bytes - The bytes
 * @returns The letters
 */
export function toLetters(bytes: Uint8Array): string {
  let text = "";

  for (let start = 0; start < bytes.length; start += STRETCH) {
    text += String.fromCharCode(...bytes.subarray(start, start + STRETCH));
  }

  return btoa(text).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/**
 * @description
 * Read the bytes that letters stand for
 *
 * @param letters - The letters
 * @returns The bytes
 * @throws {DOMException} When something else stands among them, or the last is missing
 */
export function fromLetters(letters: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(letters.replaceAll("-", "+").replaceAll("_", "/")), letter => letter.charCodeAt(0));
}
