import type { IScene } from "../types/scene.type.ts";



/**
 * @description
 * The pictures of San Andreas that can lie behind the TextDraws, in the order they are offered. They show Rockstar's game,
 * and are not under the license of the editor: see public/backgrounds/README.md, which says who made each and how they are taken out.
 * A project keeps the name of the one it is laid over, so a name stays what it is.
 */
export const SCENES: ReadonlyArray<IScene> = [
  { name: "las-venturas", title: "Las Venturas", words: "city, dusk, night, neon, strip, casino" },
  { name: "los-santos", title: "Los Santos", words: "city, day, airport, bright, sky" },
  { name: "san-fierro", title: "San Fierro", words: "city, day, bay, harbor, sea" },
  { name: "desert", title: "Desert", words: "bone county, dawn, morning, sand, calm" },
  { name: "base", title: "Desert base", words: "inside, interior, room, control room" },
];

/**
 * @description
 * What stands for no picture where one is picked for new projects, which are over black then
 */
export const NO_SCENE = "black";

/**
 * @description
 * The folder the pictures are in, from the page
 */
export const SCENE_FOLDER = "./backgrounds";

/**
 * @description
 * The longest name of a picture that is read of a project, in characters
 */
export const SCENE_NAME_MAX = 64;
