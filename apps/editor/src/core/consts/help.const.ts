import type { THelpKey } from "@satd/language";

import type { THelpAct } from "../enums/help-act.enum.ts";
import type { THelpBlock, THelpPages, THelpTarget } from "../types/help.type.ts";

import { EHelpAct } from "../enums/help-act.enum.ts";
import { EHelpBlock } from "../enums/help-block.enum.ts";



/**
 * @description
 * Write how fast somebody drives into a text of theirs
 */
const SPEED_CODE = `new Float:x, Float:y, Float:z, text[8];

GetVehicleVelocity(vehicleid, x, y, z);
format(text, sizeof text, "%d", floatround(
  floatsqroot(x*x + y*y + z*z) * 180.0));
PlayerTextDrawSetString(playerid,
  dial_text[playerid], text);`;

/**
 * @description
 * Hand a click on, for a screen that is called Shop
 */
const SHOP_CLICK_CODE = `public OnPlayerClickTextDraw(playerid, Text:clickedid)
{
  if (ClickShop(playerid, clickedid)) return 1;
  return 0;
}`;

/**
 * @description
 * Show such a screen
 */
const SHOW_CODE = "ShowShop(playerid);";

/**
 * @description
 * What an AI app is given for the tools of the editor
 */
const AI_CODE = `npx -y @eoussama/satd-mcp
  --game "C:/Games/GTA San Andreas"`;

/**
 * @description
 * Hide such a screen
 */
const HIDE_CODE = "HideShop(playerid);";

/**
 * @description
 * Hand on the clicks on TextDraws that are the same for everybody, and the Escape key
 */
const CLICKS_CODE = `public OnPlayerClickTextDraw(playerid, Text:clickedid)
{
  if (ClickShop(playerid, clickedid)) return 1;
  return 0;
}`;

/**
 * @description
 * Hand on the clicks on TextDraws each player has of their own, which there is a function for only where one of those can be clicked
 */
const PLAYER_CLICKS_CODE = `public OnPlayerClickPlayerTextDraw(playerid, PlayerText:playertextid)
{
  if (ClickPlayerShop(playerid, playertextid)) return 1;
  return 0;
}`;

/**
 * @description
 * Change what TextDraws of both kinds say
 */
const TEXTS_CODE = `TextDrawSetString(shop_title, "Closed");
PlayerTextDrawSetString(playerid,
  shop_money[playerid], "$500");`;

/**
 * @description
 * A screen as text
 */
const SCREEN_CODE = `welcome {
  text: "Welcome";
  position: 320 120;
  alignment: center;
  color: #F2C14E;
  outline: 1;
}`;

/**
 * @description
 * Make a paragraph
 *
 * @param text - What it says
 * @returns The part of a page
 */
const say = (text: THelpKey): THelpBlock => ({ kind: EHelpBlock.SAY, text });

/**
 * @description
 * Make a list of what is to be done
 *
 * @param items - What each says
 * @returns The part of a page
 */
const list = (...items: ReadonlyArray<THelpKey>): THelpBlock => ({ kind: EHelpBlock.LIST, items });

/**
 * @description
 * Make something good to know
 *
 * @param text - What it says
 * @returns The part of a page
 */
const note = (text: THelpKey): THelpBlock => ({ kind: EHelpBlock.NOTE, text });

/**
 * @description
 * Show code
 *
 * @param written - The code
 * @returns The part of a page
 */
const code = (written: string): THelpBlock => ({ kind: EHelpBlock.CODE, code: written });

/**
 * @description
 * Make a button that shows where something is
 *
 * @param target - Where it is
 * @returns The part of a page
 */
const show = (target: THelpTarget): THelpBlock => ({ kind: EHelpBlock.SHOW, target });

/**
 * @description
 * Make a button that does something
 *
 * @param what - What it does
 * @returns The part of a page
 */
const act = (what: THelpAct): THelpBlock => ({ kind: EHelpBlock.ACT, act: what });

/**
 * @description
 * The pages of everything there is to read, by its id: the steps of a tutorial, and one page for all else.
 * What is said is in the files of the help, a text for each.
 */
const PAGES = {
  firstScreen: [
    { title: "firstScreen.1.title", blocks: [say("firstScreen.1.a"), list("firstScreen.1.b", "firstScreen.1.c"), show({ find: "[data-tool=box]" })] },
    { title: "firstScreen.2.title", blocks: [list("firstScreen.2.a", "firstScreen.2.b"), note("firstScreen.2.c"), show({ find: "[data-tool=text]" })] },
    { title: "firstScreen.3.title", blocks: [say("firstScreen.3.a"), list("firstScreen.3.b", "firstScreen.3.c"), show({ field: "common.color", under: "common.box" })] },
    { title: "firstScreen.4.title", blocks: [list("firstScreen.4.a", "firstScreen.4.b", "firstScreen.4.c")] },
    { title: "firstScreen.5.title", blocks: [say("firstScreen.5.a"), say("firstScreen.5.b"), say("firstScreen.5.c"), show({ find: "[data-tour=outcome]" })] },
  ],
  speedometer: [
    { title: "speedometer.1.title", blocks: [say("speedometer.1.a"), list("speedometer.1.b", "speedometer.1.c"), show({ find: "[data-tool=prefab]" })] },
    { title: "speedometer.2.title", blocks: [say("speedometer.2.a"), list("speedometer.2.b", "speedometer.2.c", "speedometer.2.d"), show({ field: "pieceFields.full" }), note("speedometer.2.e")] },
    { title: "speedometer.3.title", blocks: [list("speedometer.3.a", "speedometer.3.b"), show({ find: "[data-tour=extras]" })] },
    { title: "speedometer.4.title", blocks: [say("speedometer.4.a"), list("speedometer.4.b", "speedometer.4.c"), show({ find: "[data-tool=prefab]" })] },
    { title: "speedometer.5.title", blocks: [list("speedometer.5.a", "speedometer.5.b", "speedometer.5.c"), show({ field: "common.scope" })] },
    { title: "speedometer.6.title", blocks: [say("speedometer.6.a"), code(SPEED_CODE), say("speedometer.6.b"), say("speedometer.6.c"), act(EHelpAct.TEMPLATES)] },
  ],
  shop: [
    { title: "shop.1.title", blocks: [list("shop.1.a", "shop.1.b", "shop.1.c"), show({ find: "[data-tool=prefab]" })] },
    { title: "shop.2.title", blocks: [list("shop.2.a", "shop.2.b")] },
    { title: "shop.3.title", blocks: [list("shop.3.a", "shop.3.b", "shop.3.c"), note("shop.3.d")] },
    { title: "shop.4.title", blocks: [say("shop.4.a"), say("shop.4.b"), note("shop.4.c")] },
    { title: "shop.5.title", blocks: [say("shop.5.a"), say("shop.5.b"), code(SHOP_CLICK_CODE), say("shop.5.c"), say("shop.5.d"), act(EHelpAct.TEMPLATES)] },
  ],
  copies: [
    { title: "copies.1.title", blocks: [list("copies.1.a", "copies.1.b"), show({ find: "[data-tool=prefab]" })] },
    { title: "copies.2.title", blocks: [list("copies.2.a", "copies.2.b")] },
    { title: "copies.3.title", blocks: [list("copies.3.a", "copies.3.b"), show({ find: "[data-tool=prefab]" })] },
    { title: "copies.4.title", blocks: [list("copies.4.a", "copies.4.b")] },
    { title: "copies.5.title", blocks: [list("copies.5.a"), note("copies.5.b")] },
  ],
  colors: [
    { title: "colors.1.title", blocks: [list("colors.1.a", "colors.1.b"), show({ find: "[data-slot=palette-section]" })] },
    { title: "colors.2.title", blocks: [say("colors.2.a")] },
    { title: "colors.3.title", blocks: [list("colors.3.a", "colors.3.b")] },
    { title: "colors.4.title", blocks: [say("colors.4.a")] },
  ],
  intoGamemode: [
    { title: "intoGamemode.1.title", blocks: [list("intoGamemode.1.a", "intoGamemode.1.b", "intoGamemode.1.c"), show({ find: "[data-tour=outcome]" })] },
    { title: "intoGamemode.2.title", blocks: [say("intoGamemode.2.a")] },
    { title: "intoGamemode.3.title", blocks: [say("intoGamemode.3.a"), code(SHOW_CODE)] },
    { title: "intoGamemode.4.title", blocks: [say("intoGamemode.4.a"), code(HIDE_CODE)] },
    { title: "intoGamemode.5.title", blocks: [say("intoGamemode.5.a"), code(CLICKS_CODE), say("intoGamemode.5.b"), code(PLAYER_CLICKS_CODE), say("intoGamemode.5.c")] },
    { title: "intoGamemode.6.title", blocks: [say("intoGamemode.6.a"), code(TEXTS_CODE), say("intoGamemode.6.b")] },
  ],
  groups: [{ title: null, blocks: [say("groups.a"), say("groups.b"), say("groups.c"), show({ find: "[data-area=layers]" }), say("groups.d"), say("groups.e"), say("groups.f")] }],
  prefabs: [{ title: null, blocks: [say("prefabs.a"), say("prefabs.b"), say("prefabs.c"), say("prefabs.d")] }],
  palettes: [{ title: null, blocks: [say("palettes.a"), say("palettes.b"), show({ find: "[data-slot=palette-section]" }), say("palettes.c"), say("palettes.d"), say("palettes.e")] }],
  gameFiles: [{ title: null, blocks: [say("gameFiles.a"), say("gameFiles.b"), act(EHelpAct.GAME_FILES), say("gameFiles.c"), say("gameFiles.d")] }],
  text: [{ title: null, blocks: [say("text.a"), show({ find: "[data-command='view.toggle-sheet'], [data-command='view.toggle-pawn']" }), code(SCREEN_CODE), say("text.b"), say("text.c"), act(EHelpAct.REFERENCE)] }],
  ai: [{ title: null, blocks: [say("ai.a"), list("ai.b", "ai.c", "ai.d"), act(EHelpAct.COPY_GUIDE), say("ai.e"), say("ai.f"), say("ai.g"), say("ai.h"), code(AI_CODE), say("ai.i"), act(EHelpAct.AI_TOOLS)] }],
  letters: [{ title: null, blocks: [say("letters.a"), say("letters.b"), act(EHelpAct.GAME_FILES)] }],
  folder: [{ title: null, blocks: [say("folder.a"), say("folder.b"), act(EHelpAct.GAME_FILES)] }],
  kept: [{ title: null, blocks: [say("kept.a"), say("kept.b")] }],
  limits: [{ title: null, blocks: [say("limits.a"), say("limits.b")] }],
  characters: [{ title: null, blocks: [say("characters.a"), say("characters.b")] }],
  wrap: [{ title: null, blocks: [say("wrap.a"), say("wrap.b"), say("wrap.c")] }],
  clicks: [{ title: null, blocks: [say("clicks.a"), say("clicks.b")] }],
  missing: [{ title: null, blocks: [say("missing.a"), say("missing.b"), say("missing.c")] }],
  scope: [{ title: null, blocks: [say("scope.a"), say("scope.b")] }],
  servers: [{ title: null, blocks: [say("servers.a"), say("servers.b")] }],
  screens: [{ title: null, blocks: [say("screens.a"), say("screens.b")] }],
  import: [{ title: null, blocks: [say("import.a"), say("import.b")] }],
  pictures: [{ title: null, blocks: [say("pictures.a"), say("pictures.b")] }],
  share: [{ title: null, blocks: [say("share.a"), say("share.b"), say("share.c")] }],
  move: [{ title: null, blocks: [say("move.a"), say("move.b")] }],
  offline: [{ title: null, blocks: [say("offline.a"), say("offline.b")] }],
} satisfies Readonly<Record<string, THelpPages>>;

/**
 * @description
 * What something to read goes by, which the browser keeps of a tutorial somebody began
 */
export type THelpEntryId = keyof typeof PAGES;

/**
 * @description
 * The pages of everything there is to read, by its id
 */
export const HELP_PAGES: Readonly<Record<THelpEntryId, THelpPages>> = PAGES;
