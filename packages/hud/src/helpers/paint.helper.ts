import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { TCommand } from "@satd/layout";
import type { ISurface, ITextures } from "@satd/raster";

import type { THudPart } from "../enums/index.ts";
import type { IArea, IHudInit, IHudPicture } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { createDisplayList, ECommandKind } from "@satd/layout";
import { paintDisplayList, toSpriteKey } from "@satd/raster";
import { PLAIN_GROUND_COLOR, SEA_COLOR } from "../consts/index.ts";
import { EHudPart } from "../enums/index.ts";
import { createAreaSurface, findArea } from "./area.helper.ts";
import { cutToMap, listTiles } from "./ground.helper.ts";
import { layoutMap } from "./map.helper.ts";
import { listHudPart } from "./part.helper.ts";



/**
 * @description
 * Move a thing to paint by whole pixels, which leaves every pixel of it as it is
 *
 * @param command - The thing to paint
 * @param area - What its corner is moved to the corner of
 * @returns The same thing, counted from there
 */
function moveInto(command: TCommand, area: IArea): TCommand {
  const { left, top, right, bottom } = command.rectangle;

  return { ...command, rectangle: { left: left - area.left, top: top - area.top, right: right - area.left, bottom: bottom - area.top } };
}

/**
 * @description
 * Paint some things on a surface that stands for a part of the screen
 *
 * @param surface - The surface
 * @param area - The part of the screen it stands for
 * @param commands - The things to paint, where they are on the screen
 * @param textures - The textures they read
 * @returns The surface with them painted on it, but for what reads a texture that is not there
 */
function paintCommands(surface: ISurface, area: IArea, commands: ReadonlyArray<TCommand>, textures: ITextures): ISurface {
  const [error, painting] = paintDisplayList(surface, createDisplayList(commands.map(command => moveInto(command, area)), [], []), textures);

  if (error !== null) {
    throw error;
  }

  return painting.surface;
}

/**
 * @description
 * Paint the ground of the map, cut to its edge: the tiles of the game and the sea around them when all the tiles are there,
 * and one plain color when any is not
 *
 * @param area - The part of the screen the map takes
 * @param init - The screen, the client and what the player has
 * @param textures - The textures of the game
 * @returns The surface the rest of the map is painted on
 */
function paintGround(area: IArea, init: IHudInit, textures: ITextures): ISurface {
  const map = layoutMap(init.screen, init.client);
  const tiles = listTiles(map);
  const isKnown = tiles.every(tile => tile.kind === ECommandKind.SPRITE && textures.sprites.has(toSpriteKey(tile.name)));
  const ground = paintCommands(createAreaSurface(area, isKnown ? SEA_COLOR : PLAIN_GROUND_COLOR), area, isKnown ? tiles : [], textures);

  cutToMap(ground, map.outline.map(corner => ({ x: corner.x - area.left, y: corner.y - area.top })));

  return ground;
}

/**
 * @description
 * Paint a part of the HUD of the game, by the rules the game paints a screen of TextDraws by.
 * What reads a texture that is not there is left out.
 *
 * @param part - The part, which is none of the client's
 * @param init - The screen, the client and what the player has
 * @param data - The widths of the glyphs
 * @param textures - The textures of the game, or what stands in for them
 * @returns The picture of the part, or null when nothing of it shows
 */
export function paintHudPart(part: THudPart, init: IHudInit, data: IFontData, textures: ITextures): TNullable<IHudPicture> {
  const commands = listHudPart(part, init, data);
  const area = findArea(commands.map(command => command.rectangle), init.screen);

  if (isNil(area)) {
    return null;
  }

  const surface = paintCommands(part === EHudPart.MAP ? paintGround(area, init, textures) : createAreaSurface(area), area, commands, textures);

  return { part, left: area.left, top: area.top, surface };
}
