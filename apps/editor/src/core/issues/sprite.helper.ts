import type { TNullable } from "@eoussama/core";
import type { IDisplayList, ISpriteName } from "@satd/layout";
import type { ITextDraw } from "@satd/model";

import type { IEditorIssue } from "../types/issue.type.ts";

import { countCommands, ECommandKind, getRuns } from "@satd/layout";
import { toSpriteKey } from "@satd/raster";
import { ESpriteIssue } from "../enums/sprite-issue.enum.ts";
import { TEXTURES } from "../game/textures.helper.ts";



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
 * and what the game view shows, where the outline view cannot.
 *
 * @param list - What the game paints for the document on the target screen
 * @param textdraws - The TextDraws of the document
 * @returns A note for each, in the order the game draws them
 */
export function findSpriteNotes(list: IDisplayList, textdraws: ReadonlyArray<ITextDraw>): Array<IEditorIssue> {
  const names = new Map(textdraws.map(textdraw => [textdraw.id, textdraw.name]));

  return findSolid(list).map(([id, box]) => ({
    code: ESpriteIssue.SOLID,
    severity: null,
    textdrawId: id,
    message: `The game draws it solid, though its color is see-through: its texture has no alpha, and the box of ${names.get(box) ?? "another TextDraw"} is drawn before it. With no box before it, it is see-through.`,
  }));
}
