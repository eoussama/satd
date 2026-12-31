/**
 * @description
 * How many global TextDraws a server holds.
 * Beyond it TextDrawCreate creates nothing and returns the invalid id, 0xFFFF.
 */
export const MAX_GLOBAL_TEXTDRAWS = 2048;

/**
 * @description
 * How many per-player TextDraws a server holds for one player.
 * Beyond it CreatePlayerTextDraw creates nothing and returns the invalid id, 0xFFFF.
 */
export const MAX_PLAYER_TEXTDRAWS = 256;

/**
 * @description
 * How long a TextDraw's name can be, in characters, which is how many the Pawn compiler keeps of the name of a variable.
 * It cuts a longer name down to them with a warning, so two names that start with the same 31 are one variable.
 * The compiler of SA-MP keeps 31, and the standard library of open.mp is written for a compiler that keeps 31 or 63:
 * a name of 31 at most is whole on both.
 */
export const MAX_NAME_LENGTH = 31;

/**
 * @description
 * How long a TextDraw's text can be, in bytes.
 * open.mp cuts a longer text down to it, and the game shows nothing of a TextDraw it receives with a longer one.
 */
export const MAX_TEXT_LENGTH = 799;

/**
 * @description
 * How many characters fit between a pair of tildes.
 * Beyond it the game replaces the whole text with "Error: unmatched tilde".
 */
export const MAX_TILDE_CODE_LENGTH = 23;

/**
 * @description
 * How long a text that holds a key token, such as ~k~~PED_SPRINT~, can be, in bytes.
 * Beyond it the game replaces the whole text with "Error: can't use k-codes in long string".
 */
export const MAX_KEY_TOKEN_TEXT_LENGTH = 255;

/**
 * @description
 * How long a sprite's text, library:texture, can be, in characters.
 * Beyond it the game loads no texture and the sprite is not drawn.
 */
export const MAX_SPRITE_TEXT_LENGTH = 63;

/**
 * @description
 * How many characters of a sprite's library name the game tells libraries apart by.
 * Beyond it two libraries that start alike are one to the game, which draws both from the one it loaded first.
 */
export const MAX_SPRITE_LIBRARY_LENGTH = 10;

/**
 * @description
 * How many textures the game holds at once for sprites and model previews together.
 * Beyond it a sprite or a model preview gets no texture: the game draws no picture,
 * and hands its text to the fonts as if it were text to draw.
 */
export const MAX_TEXTURES = 200;

/**
 * @description
 * How many palettes a document holds. No screen needs more, and a file that says it has more is not to slow the editor down.
 */
export const MAX_PALETTES = 64;

/**
 * @description
 * How many colors a palette holds, for the same reason
 */
export const MAX_PALETTE_COLORS = 256;
