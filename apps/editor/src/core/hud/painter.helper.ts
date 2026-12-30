import type { TNullable } from "@eoussama/core";
import type { IHudInit, IHudPicture, THudPart } from "@satd/hud";
import type { ITextures } from "@satd/raster";
import type { ISize } from "@satd/viewport";

import type { IGameReport, ITextureNeeds } from "../types/game.type.ts";
import type { IHudImage, IHudKit } from "../types/hud.type.ts";
import type { IHudSettings } from "../types/settings.type.ts";

import { invariant, isDefined, tryCatch } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { ARROW_SPRITE, EHudPart, FIST_ICON, HUD_FONT_DATA, layoutMap, listTiles, NORTH_SPRITE, paintChat, paintHudPart, paintKills, RING_SPRITE } from "@satd/hud";
import { ECommandKind, parseSpriteName } from "@satd/layout";
import { toPlainPixels } from "@satd/raster";
import { useGameStore } from "../../state/game.state.ts";
import { CHAT_LINES, HUD_FIST, HUD_PLAYER, HUD_RIFLE, KILLS } from "../consts/hud-sample.const.ts";
import { HUD_OVER } from "../consts/hud.const.ts";
import { getGameClient } from "../game/client.helper.ts";
import { keepSoon } from "../preview/keep.helper.ts";
import { readStageTheme } from "../stage/theme.helper.ts";
import { drawStandInPictures, drawStandInSheets } from "./stand-in.helper.ts";



/**
 * @description
 * The parts, from the first that is drawn to the last. The chat lies over all of them.
 */
const ORDER: ReadonlyArray<THudPart> = [EHudPart.CLOCK, EHudPart.HEALTH, EHudPart.MONEY, EHudPart.WEAPON, EHudPart.STARS, EHudPart.MAP, EHudPart.KILLS, EHudPart.CHAT];

/**
 * @description
 * What the HUD was last painted with, and what was known of the game then, or null before it was ever painted.
 * It is read once for as long as the game stays the one it is.
 */
let kept: TNullable<{ readonly game: TNullable<IGameReport>; readonly kit: Promise<IHudKit> }> = null;

/**
 * @description
 * List what the HUD reads of the game: its two font sheets, its own pictures, and out of the archive of models a weapon and the tiles of the map
 *
 * @returns What to read
 */
function listNeeds(): ITextureNeeds {
  const map = layoutMap({ width: 640, height: 480 }, "current");
  const names = [RING_SPRITE, NORTH_SPRITE, ARROW_SPRITE, FIST_ICON, HUD_RIFLE.icon].map(parseSpriteName);

  return {
    sheets: [EFontSheet.FONT1, EFontSheet.FONT2],
    sprites: [...names.filter(isDefined), ...listTiles(map).flatMap(tile => tile.kind === ECommandKind.SPRITE ? [tile.name] : [])],
    buttons: [],
  };
}

/**
 * @description
 * Put together what the HUD is painted with from what was read of the game. Whatever of it is not there has something that stands in for it,
 * but for the tiles of the map, which it goes without. The widths of the glyphs are those of the game only with its letters.
 *
 * @param game - What is known of the game, or null
 * @param read - The textures that were read, or null when none were
 * @returns What to paint with
 */
function createKit(game: TNullable<IGameReport>, read: TNullable<Pick<ITextures, "sheets" | "sprites">>): IHudKit {
  const { font } = readStageTheme();
  const sprites = new Map([...drawStandInPictures(font), ...read?.sprites ?? []]);
  const hasLetters = read?.sheets.has(EFontSheet.FONT1) === true && read.sheets.has(EFontSheet.FONT2);
  const isUnarmed = read?.sprites.has(FIST_ICON) === true && !read.sprites.has(HUD_RIFLE.icon);

  return {
    data: (hasLetters ? game?.data : null) ?? HUD_FONT_DATA,
    textures: { sheets: hasLetters ? read.sheets : drawStandInSheets(font), sprites, previews: new Map(), buttons: new Map() },
    weapon: isUnarmed ? HUD_FIST : HUD_RIFLE,
  };
}

/**
 * @description
 * Wait for the font of the interface to be there, which the letters that stand in for those of the game are drawn in once and for all.
 * A browser draws them in another font for as long as it is not. One that cannot be loaded is not waited for any longer.
 *
 * @returns A promise that settles once it is there, or is known not to come
 */
async function awaitLetters(): Promise<void> {
  await tryCatch(async () => document.fonts?.load(`800 16px ${readStageTheme().font}`));
}

/**
 * @description
 * Read what the HUD is painted with, out of the user's game where it is known. A game that cannot be read is painted as if it were not known.
 *
 * @param game - What is known of the game, or null
 * @returns A promise that settles with what to paint with
 */
async function readKit(game: TNullable<IGameReport>): Promise<IHudKit> {
  await awaitLetters();

  if (game === null) {
    return createKit(null, null);
  }

  const [, bundle] = await tryCatch(async () => getGameClient().textures(listNeeds()));

  // Some of it comes from the archive of models, which is not kept as a whole.
  if (bundle !== null && bundle.sprites.length > 0) {
    keepSoon();
  }

  return createKit(game, bundle === null ? null : { sheets: new Map(bundle.sheets), sprites: new Map(bundle.sprites) });
}

/**
 * @description
 * Get what the HUD is painted with, which is read again once something else is known of the game
 *
 * @returns A promise that settles with what to paint with, the same one for as long as the game stays the one it is
 */
export async function getHudKit(): Promise<IHudKit> {
  const { game } = useGameStore.getState();

  if (kept === null || kept.game !== game) {
    kept = { game, kit: readKit(game) };
  }

  return kept.kit;
}

/**
 * @description
 * Paint a part of what the game and SA-MP show
 *
 * @param part - The part
 * @param hud - How it shows
 * @param screen - The screen it shows on, in pixels
 * @param kit - What to paint with
 * @returns The picture, or null when nothing of the part is on the screen
 */
function paintPart(part: THudPart, hud: IHudSettings, screen: ISize, kit: IHudKit): TNullable<IHudPicture> {
  const init: IHudInit = { screen, client: hud.client, player: { ...HUD_PLAYER, weapon: kit.weapon } };

  switch (part) {
    case EHudPart.CHAT:
      return paintChat(screen, CHAT_LINES, hud.chatLines, hud.typing);

    case EHudPart.KILLS:
      return paintKills(screen, KILLS);

    default:
      return paintHudPart(part, init, kit.data, kit.textures);
  }
}

/**
 * @description
 * Paint everything that shows of what the game and SA-MP show, in the order it is drawn
 *
 * @param hud - What shows, and how
 * @param screen - The screen it shows on, in pixels
 * @param kit - What to paint with
 * @returns The pictures of the parts
 */
export function paintHud(hud: IHudSettings, screen: ISize, kit: IHudKit): Array<IHudPicture> {
  return ORDER.filter(part => hud.parts[part]).map(part => paintPart(part, hud, screen, kit)).filter(isDefined);
}

/**
 * @description
 * Put a picture of a part on a canvas, for the stage to draw it from
 *
 * @param picture - The picture
 * @returns The same picture, as a canvas draws it
 */
function toImage(picture: IHudPicture): IHudImage {
  const { part, left, top, surface: { width, height } } = picture;
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  const [error, pixels] = toPlainPixels(picture.surface);

  invariant(context, "The browser gives no canvas to keep the HUD on");
  invariant(error === null, "The picture of a part of the HUD is whole");
  context.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), width, height), 0, 0);

  return { part, isOver: HUD_OVER.has(part), rect: { x: left, y: top, width, height }, image: canvas };
}

/**
 * @description
 * Create what paints the HUD for the stage one time after another, and keeps the picture of each part for as long as nothing of it changes:
 * turning a part on paints that one alone, and other numbers of lines paint the chat alone.
 *
 * @returns What paints everything that shows, and gives the very same picture for a part that shows as it did
 */
export function createHudPainter(): (hud: IHudSettings, screen: ISize, kit: IHudKit) => Array<IHudImage> {
  const painted = new Map<THudPart, { readonly kit: IHudKit; readonly key: string; readonly image: TNullable<IHudImage> }>();

  return (hud, screen, kit) => ORDER.filter(part => hud.parts[part]).map((part) => {
    const { chatLines, client, typing } = hud;
    const key = JSON.stringify([screen.width, screen.height, part === EHudPart.MAP ? client : null, part === EHudPart.CHAT ? [chatLines, typing] : null]);
    const known = painted.get(part);

    if (known !== undefined && known.kit === kit && known.key === key) {
      return known.image;
    }

    const picture = paintPart(part, hud, screen, kit);
    const image = picture === null ? null : toImage(picture);

    painted.set(part, { kit, key, image });

    return image;
  }).filter(isDefined);
}
