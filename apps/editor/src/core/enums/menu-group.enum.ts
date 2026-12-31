/**
 * @description
 * The groups the rows of the command menu are under, each named after where what is in it belongs
 */
export const EMenuGroup = {

  /**
   * @description
   * What was used last, the latest first
   */
  RECENT: "recent",

  /**
   * @description
   * The properties of what is selected
   */
  PROPERTIES: "properties",

  /**
   * @description
   * What the editor does: its commands, and what is done with the project and its files
   */
  COMMANDS: "commands",

  /**
   * @description
   * How the document is looked at: the screen it is laid out on, what lies behind it, the zoom, and what shows around the canvas
   */
  VIEW: "view",

  /**
   * @description
   * The settings, each by its own name, and the sections they are in
   */
  SETTINGS: "settings",

  /**
   * @description
   * How the project is written as Pawn code, and painted as a picture
   */
  EXPORT: "export",

  /**
   * @description
   * The TextDraws of the document
   */
  TEXTDRAWS: "textdraws",

  /**
   * @description
   * The groups of the document
   */
  GROUPS: "groups",

  /**
   * @description
   * What is wrong with the document
   */
  ISSUES: "issues",

  /**
   * @description
   * The projects the browser keeps
   */
  PROJECTS: "projects",

  /**
   * @description
   * The models that can be put on the canvas
   */
  MODELS: "models",

  /**
   * @description
   * The textures that can be put on the canvas
   */
  SPRITES: "sprites",

  /**
   * @description
   * The prefabs, each to put on the canvas
   */
  PREFABS: "prefabs",

  /**
   * @description
   * The colors of the palettes, each to change wherever it is used
   */
  PALETTES: "palettes",

  /**
   * @description
   * The user's own game, and what the browser keeps of it and of the projects
   */
  GAME: "game",

  /**
   * @description
   * The shortcut of every command, to change it
   */
  SHORTCUTS: "shortcuts",

  /**
   * @description
   * What there is to read, and the ways to support the editor
   */
  HELP: "help",

  /**
   * @description
   * The lists that everything above is found in, to look through
   */
  LISTS: "lists",
} as const;

export type TMenuGroup = (typeof EMenuGroup)[keyof typeof EMenuGroup];
