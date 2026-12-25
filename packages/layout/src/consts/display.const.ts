/**
 * @description
 * How many glyphs the game gathers before it paints them.
 * While it empties its font buffer it collects the glyphs in a buffer of 1536 corners, four for each glyph.
 * It paints what that buffer holds each time it is full, and once more when the font buffer has been gone through.
 */
export const GLYPH_BATCH_SIZE = 384;

/**
 * @description
 * The kind of a run of glyphs, which stands for the glyph commands of a stretch of a display list.
 * It is a number no kind of command has.
 */
export const GLYPH_RUN = 5;
