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
 * Where the editor's code is kept
 */
export const REPOSITORY_URL = "https://github.com/eoussama/satd";

/**
 * @description
 * Where the author of the editor is left a tip
 */
export const TIP_URL = "https://to.ouss.es/tip";

/**
 * @description
 * Where the author of the editor is sponsored on GitHub
 */
export const SPONSOR_URL = "https://github.com/sponsors/eoussama";

/**
 * @description
 * The license the editor is under, as it is known
 */
export const LICENSE_NAME = "MIT License";

/**
 * @description
 * Where the license of the editor is read
 */
export const LICENSE_URL = `${REPOSITORY_URL}/blob/master/LICENSE`;

/**
 * @description
 * Where it is read who made the pictures of San Andreas that come with the editor, and on which terms they are there
 */
export const BACKGROUNDS_URL = `${REPOSITORY_URL}/tree/master/apps/editor/public/backgrounds`;

/**
 * @description
 * What the file of the notices of the work of others that is in the editor is called. The build writes it at its root.
 */
export const NOTICES_FILE = "notices.txt";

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
