import type { TNullable } from "@eoussama/core";
import type { IRectangle, IScreen } from "@satd/layout";
import type { ISurface } from "@satd/raster";

import type { IArea, IChatLine, IHudPicture, IInterfaceFont, IKill, IPlacedLine, ITypingLayout } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { BAR_COLOR, BAR_FRAME, CURSOR_COLOR, KILL_GUN, KILL_SQUARE, SHAPE_COLOR, THUMB_COLOR, TYPING_COLOR, TYPING_FRAME } from "../consts/index.ts";
import { EHudPart } from "../enums/index.ts";
import { findArea } from "./area.helper.ts";
import { layoutChat, layoutTyping } from "./chat.helper.ts";
import { layoutKills } from "./kills.helper.ts";
import { writeLines } from "./letter.helper.ts";
import { fillPolygon, fillRoundRectangle, strokeRoundRectangle } from "./shape.helper.ts";



/**
 * @description
 * Give the rectangle a line takes with its outline
 *
 * @param line - The line
 * @param font - The font
 * @param outline - How thick the outline is
 * @returns The rectangle, in pixels, with room for a letter that reaches a pixel past where its pen stands and stops
 */
function toLineRectangle(line: IPlacedLine, font: IInterfaceFont, outline: number): IRectangle {
  const start = line.letters[0]?.x ?? line.end;

  return { left: start - outline - 1, top: line.top - outline, right: line.end + outline + 1, bottom: line.top + font.line + outline + 1 };
}

/**
 * @description
 * Move the edges of a rectangle inward
 *
 * @param rectangle - The rectangle
 * @param across - How far its left and its right edge move
 * @param down - How far its top and its bottom move
 * @returns The rectangle within it
 */
function inset(rectangle: IRectangle, across: number, down: number): IRectangle {
  return { left: rectangle.left + across, top: rectangle.top + down, right: rectangle.right - across, bottom: rectangle.bottom - down };
}

/**
 * @description
 * Draw the line a player types in, with nothing typed yet, and the bar beside the chat. The client fills both from a picture of its own.
 * What stands in for it here has the same edges and colors, with plain arrows.
 *
 * @param surface - The surface, which is written over
 * @param area - The part of the screen it stands for
 * @param typing - Where the line and the bar are
 */
function drawTyping(surface: ISurface, area: IArea, typing: ITypingLayout): void {
  const { bar, box, cursor, down, thumb, up } = typing;
  const { inside, outside, radius } = TYPING_FRAME;
  const [upper, lower] = [inset(up, BAR_FRAME.inset * 2, BAR_FRAME.inset * 2), inset(down, BAR_FRAME.inset * 2, BAR_FRAME.inset * 2)];
  const middle = (bar.left + bar.right) / 2;
  const [outer, inner] = [inset(box, outside.x, outside.y), inset(box, inside.x, inside.y)];

  strokeRoundRectangle(surface, area, outer, inner, radius, SHAPE_COLOR);
  fillRoundRectangle(surface, area, inner, radius - inside.x, TYPING_COLOR);
  fillRoundRectangle(surface, area, cursor, 0, CURSOR_COLOR);
  fillRoundRectangle(surface, area, bar, BAR_FRAME.radius, SHAPE_COLOR);
  fillRoundRectangle(surface, area, inset(bar, BAR_FRAME.line, BAR_FRAME.line), BAR_FRAME.radius - BAR_FRAME.line, BAR_COLOR);
  fillRoundRectangle(surface, area, inset(thumb, BAR_FRAME.inset, 0), 1, THUMB_COLOR);
  fillPolygon(surface, area, [{ x: middle, y: upper.top }, { x: upper.right, y: upper.bottom }, { x: upper.left, y: upper.bottom }], SHAPE_COLOR);
  fillPolygon(surface, area, [{ x: middle, y: lower.bottom }, { x: lower.left, y: lower.top }, { x: lower.right, y: lower.top }], SHAPE_COLOR);
}

/**
 * @description
 * Paint the chat of the client, with the line a player types in where one does.
 * Its letters are the ones of this package, since the client writes in none of the game's.
 *
 * @param screen - The screen
 * @param lines - The lines there are, the oldest first
 * @param page - How many lines a page has
 * @param isTyping - Whether the player types
 * @returns The picture of the chat, or null when nothing of it shows
 */
export function paintChat(screen: IScreen, lines: ReadonlyArray<IChatLine>, page: number, isTyping: boolean): TNullable<IHudPicture> {
  const chat = layoutChat(screen, lines, page);
  const typing = isTyping ? layoutTyping(screen, page) : null;
  const area = findArea([...chat.lines.map(line => toLineRectangle(line, chat.font, chat.outline)), ...(isNil(typing) ? [] : [typing.box, typing.bar])], screen);

  if (isNil(area)) {
    return null;
  }

  const surface = writeLines(area, chat.lines, chat.font, chat.outline);

  if (!isNil(typing)) {
    drawTyping(surface, area, typing);
  }

  return { part: EHudPart.CHAT, left: area.left, top: area.top, surface };
}

/**
 * @description
 * Paint the list of kills of the client. The weapon of each is a plain gun on the black square that is there in the game,
 * since the client draws it with a font of its own that is not read.
 *
 * @param screen - The screen
 * @param kills - The kills, the oldest first
 * @returns The picture of the list, or null when it is empty
 */
export function paintKills(screen: IScreen, kills: ReadonlyArray<IKill>): TNullable<IHudPicture> {
  const { font, rows } = layoutKills(screen, kills);
  const lines = rows.flatMap(({ killer, victim }) => [killer, victim]);
  const area = findArea([...lines.map(line => toLineRectangle(line, font, 1)), ...rows.map(({ square }) => square)], screen);

  if (isNil(area)) {
    return null;
  }

  const surface = writeLines(area, lines, font, 1);

  for (const { square } of rows) {
    fillRoundRectangle(surface, area, square, KILL_SQUARE.radius, KILL_SQUARE.color);
    fillPolygon(surface, area, KILL_GUN.map(({ x, y }) => ({ x: square.left + x, y: square.top + y })), SHAPE_COLOR);
  }

  return { part: EHudPart.KILLS, left: area.left, top: area.top, surface };
}
