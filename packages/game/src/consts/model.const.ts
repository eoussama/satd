import { MAX_TEXTURES } from "@satd/model";



/**
 * @description
 * How many previews are kept once they were rendered. The client has as many texture slots, so no screen shows more.
 * One takes 262,144 bytes.
 */
export const MAX_KEPT_PREVIEWS = MAX_TEXTURES;

/**
 * @description
 * How many models are kept once they were read, besides those of the screen that is being read.
 * One takes up to a few million bytes, most of them its textures, and reading it again takes a few thousandths of a second.
 */
export const MAX_KEPT_MODELS = 64;

/**
 * @description
 * The names, in small letters, of the two dictionaries the game makes as it starts and puts nothing in.
 * A definition gives the first to a model with no textures of its own. No archive has a file of either name.
 * See "How the client finds a library" in docs/assets.md.
 */
export const EMPTY_DICTIONARIES: ReadonlySet<string> = new Set(["generic", "skin"]);

/**
 * @description
 * The name of the model a definition gives a number with no model file. That of skin 0 is one: the game puts the player
 * together from clothes.
 */
export const NO_MODEL = "null";

/**
 * @description
 * The name the bounds of the collision models of an archive are kept under among its files.
 * It is longer than any name an archive can hold.
 */
export const BOUNDS_NAME = "bounds-of-every-model";

/**
 * @description
 * The folder the files of custom models are kept under, which no game has
 */
export const CUSTOM_FOLDER = "custom";

/**
 * @description
 * The least and the greatest number a server can give a custom skin.
 * See "Custom models" in docs/models.md.
 */
export const CUSTOM_SKIN_MODELS: readonly [number, number] = [20001, 30000];

/**
 * @description
 * The least and the greatest number a server can give a custom object.
 * See "Custom models" in docs/models.md.
 */
export const CUSTOM_OBJECT_MODELS: readonly [number, number] = [-30000, -1000];
