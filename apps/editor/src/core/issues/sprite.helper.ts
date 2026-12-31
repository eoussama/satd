import type { TNullable } from "@eoussama/core";
import type { IDisplayList, ISpriteName } from "@satd/layout";
import type { IDocument } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";

import { countCommands, ECommandKind, getRuns } from "@satd/layout";
import { readHolders } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { toSpriteKey } from "@satd/raster";
import { ESpriteIssue } from "../enums/sprite-issue.enum.ts";
import { TEXTURES } from "../game/textures.helper.ts";
import { getGroupTitle } from "../group/name.helper.ts";



/**
 * @description
 * The alpha of a color that hides all that is behind it, which is also the part of a color its alpha is
 */
const OPAQUE = 0xFF;

/**
 * @description
 * The texture scripts draw a flat rectangle with, which is known to have no alpha without the user's game (docs/rendering/sprites.md, "A plain rectangle")
 */
const PLAIN_TEXTURE = "ld_spac:white";

/**
 * @description
 * Tell whether the texture of a sprite has an alpha of its own, as far as that is known: from the user's game once the texture was read from it
 *
 * @param name - The library and the texture
 * @returns Whether it has, or null while it is not known
 */
function readAlpha(name: ISpriteName): TNullable<boolean> {
  const key = toSpriteKey(name);

  return TEXTURES.sprites.get(key)?.hasAlpha ?? (key.toLowerCase() === PLAIN_TEXTURE ? false : null);
}

/**
 * @description
 * List the sprites with a see-through color that the game draws solid, with the TextDraw whose box has it do so.
 * The game blends a sprite whose texture has no alpha by that of its color only while the last box that was drawn has text drawn after it:
 * a box switches the blending off, and the font buffer switches it back on each time it is emptied of text
 * (docs/rendering/sampling.md, "Blending of a sprite that follows a box"). The HUD of the game has it on as the TextDraws begin.
 *
 * @param list - What the game paints for the document
 * @returns The id of each sprite, and that of the TextDraw with the box, in the order the game draws them
 */
function findSolid(list: IDisplayList): Array<readonly [id: string, box: string]> {
  const solid: Array<readonly [id: string, box: string]> = [];
  let box: TNullable<string> = null;
  let index = 0;
  let flush = 0;

  for (const run of getRuns(list)) {
    // Text can be emptied from the buffer that paints nothing, between any two things that are painted.
    for (; (list.flushes[flush]?.start ?? Infinity) <= index; flush++) {
      box = null;
    }

    if (run.kind === ECommandKind.RECTANGLE) {
      box = run.textdrawId;
    }
    else if (run.kind === ECommandKind.SPRITE && box !== null && (run.color & OPAQUE) !== OPAQUE && readAlpha(run.name) === false) {
      solid.push([run.textdrawId, box]);
    }

    index += countCommands(run);
  }

  return solid;
}

/**
 * @description
 * Say of each sprite the game draws solid though its color is see-through that it does, and why. Nothing is wrong with it: it is what the game does,
 * and what the game view shows, where the outline view cannot. Of what is ready-made it is said once for all of its rectangles, on the first of them.
 *
 * @param list - What the game draws
 * @param document - The document
 * @returns The notes, in the order the game draws the sprites in
 */
export function findSpriteNotes(list: IDisplayList, document: Pick<IDocument, "groups" | "textdraws">): Array<IEditorIssue> {
  const solid = findSolid(list);

  if (solid.length === 0) {
    return [];
  }

  const textdraws = new Map(document.textdraws.map(textdraw => [textdraw.id, textdraw]));
  const pieces = new Map(document.groups.filter(isPiece).map(group => [group.id, group]));
  const holders = pieces.size === 0 ? new Map<string, string>() : readHolders(document.groups);
  const told = new Set<string>();

  return solid.flatMap(([id, box]) => {
    const { group = null, part } = textdraws.get(id) ?? {};
    const piece = part === undefined || group === null ? undefined : pieces.get(holders.get(group) ?? "");
    const key = `${piece?.id ?? ""} ${box}`;
    const name = textdraws.get(box)?.name ?? "another TextDraw";

    if (piece !== undefined && told.has(key)) {
      return [];
    }

    told.add(key);

    return [{
      code: ESpriteIssue.SOLID,
      severity: null,
      textdrawId: id,
      message: piece === undefined
        ? `The game draws it solid, though its color is see-through: its texture has no alpha, and the box of ${name} is drawn before it. With no box before it, it is see-through.`
        : `The game draws the rectangles of ${getGroupTitle(piece)} solid, though their color is see-through: their texture has no alpha, and the box of ${name} is drawn before them. With no box before them, they are see-through.`,
    }];
  });
}
