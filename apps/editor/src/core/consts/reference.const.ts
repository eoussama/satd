import { REPOSITORY_URL } from "./about.const.ts";



/**
 * @description
 * What a link of the about section is called, and where it goes
 */
interface IAboutLink {

  /**
   * @description
   * What the link is called
   */
  readonly title: string;

  /**
   * @description
   * What is found there, in a few words
   */
  readonly hint: string;

  /**
   * @description
   * Where the link goes
   */
  readonly url: string;
}

/**
 * @description
 * The references the editor is built from: three that are checked against the game's own files and code, and the one of its own text format
 */
export const REFERENCE_LINKS: ReadonlyArray<IAboutLink> = [
  { title: "How the game draws a TextDraw", hint: "The rules the editor draws by, from the canvas to draw order.", url: `${REPOSITORY_URL}/blob/master/docs/rendering.md` },
  { title: "TextDraws from the script's side", hint: "The natives of SA-MP and open.mp, their defaults and limits.", url: `${REPOSITORY_URL}/blob/master/docs/scripting.md` },
  { title: "The game files the editor reads", hint: "The font files and texture dictionaries, and how they are read in a browser.", url: `${REPOSITORY_URL}/blob/master/docs/assets.md` },
  { title: "TextDraws written as text", hint: "The format of the text beside the canvas, whole.", url: `${REPOSITORY_URL}/blob/master/docs/dsl.md` },
];
