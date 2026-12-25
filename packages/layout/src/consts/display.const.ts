/**
 * @description
 * How many glyphs the game gathers before it paints them.
 * While it empties its font buffer it collects the glyphs in a buffer of 1536 corners, four for each glyph.
 * It paints what that buffer holds each time it is full, and once more when the font buffer has been gone through.
 */
export const GLYPH_BATCH_SIZE = 384;
