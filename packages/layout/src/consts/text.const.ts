import type { TKeyNames } from "../types/index.ts";



/**
 * @description
 * What the client shows in place of a text whose tildes do not pair up,
 * or that holds more than 23 bytes between two of them
 */
export const UNMATCHED_TILDE_TEXT = "Error: unmatched tilde";

/**
 * @description
 * What the client shows in place of a text that holds a key token and is longer than 255 bytes
 */
export const LONG_KEY_TEXT = "Error: can't use k-codes in long string";

/**
 * @description
 * How many bytes a token is taken to have where the game steps back over one: a tilde, one byte and a tilde.
 * The game steps back by this much whatever the token's real length, so a token written longer is cut in the wrong place.
 */
export const TOKEN_LENGTH = 3;

/**
 * @description
 * How many bytes of a text the game copies to measure a piece of it, counted from the piece's start.
 * A run of glyphs that goes on past the copy is measured only as far as the copy reaches.
 */
export const MAX_MEASURED_LENGTH = 399;

/**
 * @description
 * The gap the game leaves under each line, in pixels at a scale of 1.
 * With half the height of a short glyph, it makes the distance from one line to the next.
 */
export const LINE_GAP = 2;

/**
 * @description
 * The game's right justify wrap, in pixels: where text aligned to the right starts wrapping, and where its box starts.
 * The client never sets it. It holds what the game's own HUD last wrote to it,
 * which is 0 on every frame the HUD is drawn on.
 */
export const RIGHT_JUSTIFY_WRAP = 0;

/**
 * @description
 * What a key token shows when nobody says which key an action has: nothing
 */
export const NO_KEY_NAMES: TKeyNames = {};
