import type { ITextDraw } from "@satd/model";
import type { ISpritePicture } from "@satd/raster";

import { createTextDraw, EFont, EPieceKind, EScope } from "@satd/model";
import { afterEach, describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { layOut } from "../../test/layout.ts";
import { putPiece } from "../../test/pieces.ts";
import { TEXTURES } from "../game/textures.helper.ts";
import { findSpriteNotes } from "./sprite.helper.ts";



const SPRITES = TEXTURES.sprites as Map<string, ISpritePicture>;

/**
 * @description
 * Make a box
 *
 * @param id - Its id, which is its name too
 * @param font - The font of the blank it has for a text
 * @returns The box
 */
function box(id: string, font: ITextDraw["font"] = EFont.SUBTITLES): ITextDraw {
  return createTextDraw({ id, name: id, font, text: "_", useBox: true, textSize: { x: 200, y: 0 }, letterSize: { x: 0, y: 5 } });
}

/**
 * @description
 * Make a sprite with a color that is half see-through
 *
 * @param id - Its id, which is its name too
 * @param init - What else tells it from others
 * @returns The sprite
 */
function sprite(id: string, init: Partial<ITextDraw> = {}): ITextDraw {
  return createTextDraw({ id, name: id, font: EFont.SPRITE, text: "LD_SPAC:white", textSize: { x: 50, y: 5 }, color: 0xFFFFFF30, ...init });
}

/**
 * @description
 * Tell which TextDraws are said to be drawn solid
 *
 * @param textdraws - The TextDraws of a document
 * @returns Their ids
 */
function solid(...textdraws: ReadonlyArray<ITextDraw>): Array<string | null> {
  return findSpriteNotes(layOut(textdraws).list, { groups: [], textdraws }).map(({ textdrawId }) => textdrawId);
}

describe("the notes of the sprites", () => {
  afterEach(() => {
    SPRITES.clear();
  });

  it("should say of a see-through sprite after a box that the game draws it solid, and which box has it do so, as a note", () => {
    const textdraws = [box("Panel"), sprite("Track")];
    const notes = findSpriteNotes(layOut(textdraws).list, { groups: [], textdraws });

    expect(notes).toEqual([{
      code: "sprite-solid",
      severity: null,
      textdrawId: "Track",
      message: "The game draws it solid, though its color is see-through: its texture has no alpha, and the box of Panel is drawn before it. With no box before it, it is see-through.",
    }]);
  });

  it("should say it once of what is ready-made, for each box, however many rectangles that is made of", () => {
    const { groups, textdraws: parts } = putPiece(nest(), EPieceKind.WINDOW, { "bar-color": 0x11223380, "color": 0x44556680 });
    const textdraws = [box("Panel"), ...parts, sprite("Track")];
    const notes = findSpriteNotes(layOut(textdraws).list, { groups, textdraws });

    expect(notes.map(({ textdrawId }) => textdrawId)).toEqual(["window_bar", "Track"]);
    expect(notes[0]?.message).toBe("The game draws the rectangles of window solid, though their color is see-through: their texture has no alpha, and the box of Panel is drawn before them. With no box before them, they are see-through.");
  });

  it("should say nothing of one before every box, of one whose color hides what is behind it, and of a model preview", () => {
    expect(solid(sprite("Track"), box("Panel"))).toEqual([]);
    expect(solid(box("Panel"), sprite("Track", { color: 0xFFFFFFFF }))).toEqual([]);
    expect(solid(box("Panel"), sprite("Car", { font: EFont.PREVIEW }))).toEqual([]);
  });

  it("should say nothing once text was drawn between the two, which switches the blending on again", () => {
    // Text waits in the font buffer until text of the other sheet of fonts comes.
    const [first, second] = [EFont.SUBTITLES, EFont.GOTHIC].map((font, index) => createTextDraw({ id: `text${index}`, name: `text${index}`, text: "Fuel", font }));

    expect(solid(box("Panel"), first!, sprite("Track"))).toEqual(["Track"]);
    expect(solid(box("Panel"), first!, second!, sprite("Track"))).toEqual([]);
    expect(solid(box("Panel"), first!, second!, box("Other", EFont.GOTHIC), sprite("Track"))).toEqual(["Track"]);
    // So it is with texts that show nothing.
    expect(solid(box("Panel"), { ...first!, text: "_" }, { ...second!, text: "_" }, sprite("Track"))).toEqual([]);
    // The blank of a box is a text as well.
    expect(solid(box("Panel"), first!, second!, box("Other"), sprite("Track"))).toEqual([]);
  });

  it("should go by the order the game draws in, the global ones first", () => {
    expect(solid(sprite("Track", { scope: EScope.PLAYER }), box("Panel"))).toEqual(["Track"]);
  });

  it("should know of another texture only once it was read from the user's game", () => {
    const textdraws = [box("Panel"), sprite("Icon", { text: "hud:radardisc" }), sprite("Beat", { text: "ld_beat:left" })];
    const picture = { width: 1, height: 1, pixels: new Uint8Array(4) };

    expect(solid(...textdraws)).toEqual([]);

    SPRITES.set("hud:radardisc", { ...picture, hasAlpha: true });
    SPRITES.set("ld_beat:left", { ...picture, hasAlpha: false });

    expect(solid(...textdraws)).toEqual(["Beat"]);
  });
});
