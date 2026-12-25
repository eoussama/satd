/**
 * @description
 * How many textures one draw call reads from.
 * A context of WebGL2 has at least 16 texture units for what it paints. Half of them are used:
 * a screen rarely changes texture that often between two commands, and a shader that picks among fewer is shorter.
 */
export const TEXTURE_UNITS = 8;

/**
 * @description
 * How many quads the buffers of a frame have room for when they are created
 */
export const FRAME_CAPACITY = 1024;

/**
 * @description
 * How many times larger a buffer gets each time it is too small.
 * Growing by a factor keeps the number of times a buffer is replaced small, however long a list gets.
 */
export const FRAME_GROWTH = 2;

/**
 * @description
 * How many numbers a draw call takes in the list of them: the first quad it draws, how many it draws,
 * and how many textures it reads from
 */
export const BATCH_FIELDS = 3;
