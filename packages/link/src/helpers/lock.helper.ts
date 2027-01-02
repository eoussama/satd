import { ELinkProblem } from "../enums/index.ts";
import { LinkError } from "../errors/index.ts";
import { joinBytes } from "./pack.helper.ts";



/**
 * @description
 * How many random bytes a key is made with besides the password, so that the same password never makes the same key twice
 */
const SALT_LENGTH = 16;

/**
 * @description
 * How many random bytes AES-GCM starts from
 */
const START_LENGTH = 12;

/**
 * @description
 * How often the password is hashed for its key, which is what trying one password after another has to do each time.
 * OWASP asks for no less with SHA-256. It is a part of the form of a locked link: another number would be another form.
 */
const ROUNDS = 600_000;

/**
 * @description
 * Make the key of a password
 *
 * @param password - The password. One that is typed with an accent of its own is the same as one that is typed in one piece.
 * @param salt - The random bytes it is made with
 * @returns A promise that settles with the key
 */
async function makeKey(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const secret = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);

  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", iterations: ROUNDS, salt }, secret, { name: "AES-GCM", length: 256 }, false, ["decrypt", "encrypt"]);
}

/**
 * @description
 * Encrypt bytes with a password
 *
 * @param bytes - The bytes
 * @param password - The password
 * @returns A promise that settles with what they are encrypted into, with the random bytes it takes to read them again in front
 */
export async function lockBytes(bytes: Uint8Array<ArrayBuffer>, password: string): Promise<Uint8Array<ArrayBuffer>> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const start = crypto.getRandomValues(new Uint8Array(START_LENGTH));
  const locked = await crypto.subtle.encrypt({ name: "AES-GCM", iv: start }, await makeKey(password, salt), bytes);

  return joinBytes([salt, start, new Uint8Array(locked)]);
}

/**
 * @description
 * Read encrypted bytes with a password. What is damaged reads the same as what has another password: nothing tells the two apart.
 *
 * @param locked - What they are encrypted into
 * @param password - The password
 * @returns A promise that settles with the bytes
 * @throws {LinkError} When the password is another one
 */
export async function unlockBytes(locked: Uint8Array<ArrayBuffer>, password: string): Promise<Uint8Array<ArrayBuffer>> {
  const salt = locked.slice(0, SALT_LENGTH);
  const start = locked.slice(SALT_LENGTH, SALT_LENGTH + START_LENGTH);

  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: start }, await makeKey(password, salt), locked.slice(SALT_LENGTH + START_LENGTH)));
  }
  catch (cause) {
    throw new LinkError(ELinkProblem.WRONG_PASSWORD, { cause });
  }
}
