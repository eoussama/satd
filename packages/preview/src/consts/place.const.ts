/**
 * @description
 * How far from the camera a skin stands at a zoom of 1. The picture is that many units high there,
 * which holds a standing ped.
 * See "Where the model is put" in docs/rendering/previews.md.
 */
export const SKIN_DISTANCE = 2.25;

/**
 * @description
 * How high the origin of a skin stands, which is near its hips: a little above the camera's own height of 50.
 * It is the 32-bit float the client holds.
 */
export const SKIN_HEIGHT = Math.fround(50.05);

/**
 * @description
 * The one skin the client puts higher than the others
 */
export const RAISED_SKIN_MODEL = 162;

/**
 * @description
 * How high the origin of that skin stands: a tenth above the others, added in 32-bit floats as the client adds it,
 * which comes out one step of a float below 50.15
 */
export const RAISED_SKIN_HEIGHT = Math.fround(SKIN_HEIGHT + Math.fround(0.1));

/**
 * @description
 * How far from the camera a skin stops being drawn at all: the game compares the square of its distance with this.
 * It is a zoom of 37.7.
 * See "Far and near" in docs/models.md.
 */
export const SKIN_LIMIT_SQUARED = 2 * 60 * 60;

/**
 * @description
 * What a vehicle stands away from the camera beside twice the radius of its collision sphere, at a zoom of 1
 */
export const VEHICLE_MARGIN = 1;

/**
 * @description
 * What a boat stands away from the camera beside two and a half times the radius of its collision sphere.
 * The zoom is not used for a boat.
 */
export const BOAT_MARGIN = 5.5;

/**
 * @description
 * How many times the radius of its collision sphere a boat stands away beside its margin
 */
export const BOAT_RADIUS_SCALE = 2.5;

/**
 * @description
 * What an object stands away from the camera beside two and a quarter times the radius of its collision sphere,
 * at a zoom of 1. An object with no collision data stands this far away, ten times the near plane.
 */
export const OBJECT_MARGIN = 0.1;

/**
 * @description
 * How many times the radius of its collision sphere an object stands away beside its margin
 */
export const OBJECT_RADIUS_SCALE = 2.25;

/**
 * @description
 * The radius of the collision sphere all weapons share, whatever their size. Its center is the origin.
 * See "Collision bounds" in docs/models.md.
 */
export const WEAPON_RADIUS = 0.25;

/**
 * @description
 * The radius of the collision sphere all clumps that are no weapon and cannot be animated share. Its center is the origin.
 */
export const CLUMP_RADIUS = 2;

/**
 * @description
 * How far the placeholder is turned about z, in degrees. The rotation of the TextDraw is not used for it.
 */
export const PLACEHOLDER_TURN = 180;

/**
 * @description
 * The most bytes the collision model of a custom object can have for the client to take it
 */
export const MAX_CUSTOM_COLLISION_SIZE = 262144;
