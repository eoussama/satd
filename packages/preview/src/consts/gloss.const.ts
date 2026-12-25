import type { IVector3 } from "@satd/model";



/**
 * @description
 * How many times more than its place is lit the gloss of a vehicle is: its highlights and its reflections
 */
export const GLOSS_SCALE = 1.85;

/**
 * @description
 * What the light of the highlights gives. The game switches this light on beside its own two for a material
 * that has a highlight, and it does more than draw one: its ambient light adds three quarters to what the material
 * gives back of all the others, which is most of what makes the paint of a vehicle bright.
 * See "Highlights" in docs/models.md.
 */
export const HIGHLIGHT_LIGHT = { ambient: 0.75, diffuse: 0.25, specular: 0.65 } as const;

/**
 * @description
 * How many times the strength of a highlight counts for how bright it is, beside the gloss
 */
export const HIGHLIGHT_SCALE = 2;

/**
 * @description
 * How sharp a highlight of a strength of 1 is: the power its falloff is raised to. A weaker one is wider.
 */
export const HIGHLIGHT_POWER = 100;

/**
 * @description
 * The way a surface faces that has the highlight at its brightest: halfway between the direction to the game's sun
 * and the one to the viewer, which is north for the camera of a preview, the same for every point of the picture
 */
export const HIGHLIGHT_DIRECTION: IVector3 = { x: -0.5, y: 0.5, z: Math.SQRT1_2 };

/**
 * @description
 * What the shininess of a material is multiplied by, beside the gloss, for how much of a reflection is added to it, out of 255
 */
export const ADDED_REFLECTION_LEVEL = 254;

/**
 * @description
 * How much of a reflection that is blended over a material shows, beside the gloss, out of 255. No material has a say in it.
 */
export const BLENDED_REFLECTION_LEVEL = 24;

/**
 * @description
 * How the name of a picture starts that is blended over a surface and not added to it
 */
export const BLENDED_REFLECTION_PREFIX = "x";

/**
 * @description
 * How many units a vehicle moves for the picture it reflects to slide by its whole length, for a slide of 1
 */
export const REFLECTION_SPAN = 50;

/**
 * @description
 * The most a picture that is blended over a surface slides down it as the vehicle leans
 */
export const REFLECTION_LEAN = 0.1;

/**
 * @description
 * The square of the distance from which the game draws the parts of a vehicle without reflections: 63.6 units.
 * Its wheels keep theirs.
 */
export const REFLECTION_LIMIT_SQUARED = 2 * 45 * 45;
