import type { TMenuGroup } from "../enums/menu-group.enum.ts";

import { t } from "@satd/language";
import { EMenuGroup } from "../enums/menu-group.enum.ts";



/**
 * @description
 * What each group of the command menu is called over its rows. A model and a texture are called by their names alone,
 * so over them stands what choosing one does: it is added, and what is selected keeps the one it shows. Where it is offered for that too,
 * that stands over those.
 */
export const MENU_GROUP_TITLES: Readonly<Record<TMenuGroup, string>> = {
  [EMenuGroup.RECENT]: t("menu.usedLast"),
  [EMenuGroup.PROPERTIES]: t("common.properties"),
  [EMenuGroup.COMMANDS]: t("common.commands"),
  [EMenuGroup.VIEW]: t("common.view"),
  [EMenuGroup.SETTINGS]: t("common.settings"),
  [EMenuGroup.EXPORT]: t("common.exportOptions"),
  [EMenuGroup.TEXTDRAWS]: t("common.textdrawsTitle"),
  [EMenuGroup.GROUPS]: t("common.groups"),
  [EMenuGroup.ISSUES]: t("common.issuesTitle"),
  [EMenuGroup.PROJECTS]: t("common.projectsTitle"),
  [EMenuGroup.MODELS]: t("menu.addAModelPreview"),
  [EMenuGroup.SPRITES]: t("menu.addASprite"),
  [EMenuGroup.PREFABS]: t("common.prefabsTitle"),
  [EMenuGroup.PALETTES]: t("menu.changeAColorWhereverItIsUsed"),
  [EMenuGroup.GAME]: t("common.gameFilesAndStorage"),
  [EMenuGroup.SHORTCUTS]: t("common.shortcuts"),
  [EMenuGroup.HELP]: t("common.help"),
  [EMenuGroup.LISTS]: t("menu.lookThrough"),
};

/**
 * @description
 * How much more or less each group is what people look for than the others, for what answers as well to what is typed.
 * What the editor does and sets comes before what a document, a game or a browser happens to have. The models and the textures
 * are thousands of names, among which there is one for nearly any word: the other name of a command comes before one of them.
 * The shortcuts, which have the names of all the commands, come after those.
 */
export const MENU_GROUP_WEIGHTS: Readonly<Record<TMenuGroup, number>> = {
  [EMenuGroup.RECENT]: 0,
  [EMenuGroup.PROPERTIES]: 6,
  [EMenuGroup.COMMANDS]: 4,
  [EMenuGroup.VIEW]: 3,
  [EMenuGroup.SETTINGS]: 2,
  [EMenuGroup.EXPORT]: -4,
  [EMenuGroup.TEXTDRAWS]: 1,
  [EMenuGroup.GROUPS]: 1,
  [EMenuGroup.ISSUES]: -12,
  [EMenuGroup.PROJECTS]: 0,
  [EMenuGroup.MODELS]: -45,
  [EMenuGroup.SPRITES]: -47,
  [EMenuGroup.PREFABS]: 2,
  [EMenuGroup.PALETTES]: 2,
  [EMenuGroup.GAME]: 0,
  [EMenuGroup.SHORTCUTS]: -30,
  [EMenuGroup.HELP]: -2,
  [EMenuGroup.LISTS]: 1,
};

/**
 * @description
 * How many rows of a group are listed among the others while something is searched for: of the one with the best answer, and of each other.
 * The rest are one level down.
 */
export const MENU_GROUP_LIMITS = { first: 8, other: 4 } as const;

/**
 * @description
 * How many of the things that were used last are listed while nothing is typed
 */
export const MENU_RECENT_SHOWN = 5;

/**
 * @description
 * How many of the projects that are open are listed while nothing is typed. The rest are one level down.
 */
export const MENU_OPEN_SHOWN = 5;

/**
 * @description
 * How many of the things that were used last are kept: more than are listed, since some cannot be done at times
 */
export const MENU_RECENT_KEPT = 12;

/**
 * @description
 * How many things are offered where nothing answers to what is typed
 */
export const MENU_NEAREST = 3;

/**
 * @description
 * The key what was used last is kept under in the browser's local storage
 */
export const MENU_STORAGE_KEY = "satd.menu";

/**
 * @description
 * How tall a row of the menu is, in CSS pixels, and a heading as well: every one is as tall,
 * which is what lets the menu render only the ones in view
 */
export const MENU_ROW_HEIGHT = 30;

/**
 * @description
 * What people type for a word the editor writes another way: British spelling, and what is cut short
 */
export const MENU_SPELLINGS: Readonly<Record<string, string>> = {
  armour: "armor",
  behaviour: "behavior",
  bg: "background",
  centre: "center",
  centred: "center",
  colour: "color",
  colours: "color",
  grey: "gray",
  px: "pixel",
  td: "textdraw",
  tds: "textdraw",
};

/**
 * @description
 * The words that say nothing of what is looked for. One that is not found is left out, as long as another word is typed.
 */
export const MENU_FILLERS: ReadonlySet<string> = new Set(["a", "an", "and", "as", "by", "do", "for", "i", "in", "is", "it", "me", "my", "of", "on", "or", "please", "the", "this", "to", "with", ...t("menu.fillers").split(/[,،、，]\s*/)]);

/**
 * @description
 * How many rows a page key goes up or down the menu
 */
export const MENU_PAGE_STEP = 8;

/**
 * @description
 * How long what is typed has to rest before it is said how many rows there are for it, in milliseconds:
 * whoever listens hears the letters first
 */
export const MENU_SAY_DELAY = 600;

/**
 * @description
 * How wide the menu is in the middle of the window, in CSS pixels
 */
export const MENU_WIDTH = 592;

/**
 * @description
 * How wide the menu is at a side of the window, where it makes room for what its values change, in CSS pixels: about as wide as a panel
 */
export const MENU_ASIDE_WIDTH = 344;

/**
 * @description
 * What people look for who type a code of a text, by its small letter. To a search a tilde only stands between two words, and would leave a single letter.
 */
export const MENU_CODES: Readonly<Record<string, string>> = {
  r: t("menu.codeRed"),
  g: t("menu.codeGreen"),
  b: t("menu.codeBlue"),
  y: t("menu.codeYellow"),
  p: t("menu.codePurple"),
  w: t("menu.codeWhite"),
  s: t("menu.codeWhite"),
  l: t("menu.codeBlack"),
  h: t("menu.codeLighter"),
};
