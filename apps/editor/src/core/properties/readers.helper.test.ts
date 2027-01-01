import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { createTextDraw, EFont } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { COLOR_FIELDS, KIND_COLOR_FIELDS, TEXT_FIELD, TEXTURE_FIELD } from "../consts/fields.const.ts";
import { NUMBER_FIELDS } from "../consts/number-fields.const.ts";
import { toSetEdit } from "./edit.helper.ts";
import { MIXED } from "./mixed.helper.ts";
import { changeField, getSharedField, listReaders, updateFieldGesture } from "./readers.helper.ts";



/**
 * @description
 * A card: a picture of a car, the icon beside it, and what the two texts of it say
 */
const CARD = [
  createTextDraw({ id: "car", name: "car", font: EFont.PREVIEW, preview: { model: 411, vehicleColors: [3, 1] }, letterSize: { x: 9, y: 9 } }),
  createTextDraw({ id: "icon", name: "icon", font: EFont.SPRITE, text: "hud:radardisc" }),
  createTextDraw({ id: "name", name: "name", text: "Infernus", useBox: true, boxColor: 0xFF0000FF }),
  createTextDraw({ id: "price", name: "price", text: "Infernus" }),
];

/**
 * @description
 * Read a TextDraw of the store's document
 *
 * @param id - Its id
 * @returns The TextDraw
 */
function read(id: string): ITextDraw {
  return useDocumentStore.getState().history.present.state.textdraws.find(textdraw => textdraw.id === id)!;
}

describe("the TextDraws a field is of", () => {
  beforeEach(() => {
    useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: CARD }), null, CARD.map(({ id }) => id));
  });

  it("should be the ones the game reads it for, and all where that is none", () => {
    const ids = (field: Parameters<typeof listReaders>[0], textdraws: ReadonlyArray<ITextDraw> = CARD): Array<string> => listReaders(field, textdraws).map(({ id }) => id);

    expect(ids(NUMBER_FIELDS.positionX)).toEqual(["car", "icon", "name", "price"]);
    expect(ids(NUMBER_FIELDS.model)).toEqual(["car"]);
    expect(ids(NUMBER_FIELDS.letterX)).toEqual(["name", "price"]);
    expect(ids(COLOR_FIELDS.boxColor)).toEqual(["name"]);
    expect(ids(COLOR_FIELDS.backgroundColor)).toEqual(["car", "name", "price"]);
    expect(ids(NUMBER_FIELDS.model, CARD.slice(2))).toEqual(["name", "price"]);
  });

  it("should be those it would be of where the game reads it for none of them, and never the ones of another kind", () => {
    const flat = createTextDraw({ id: "flat", name: "flat", shadow: 0, outline: 0 });

    // The text has no outline and no shadow to color, and the background color of the preview is what lies behind its model.
    expect(listReaders(KIND_COLOR_FIELDS.edge, [CARD[0]!, flat]).map(({ id }) => id)).toEqual(["flat"]);
    expect(listReaders(KIND_COLOR_FIELDS.behind, [CARD[0]!, flat]).map(({ id }) => id)).toEqual(["car"]);
  });

  it("should tell what a text says from the texture a sprite names", () => {
    expect(getSharedField(CARD, TEXT_FIELD)).toBe("Infernus");
    expect(getSharedField(CARD, TEXTURE_FIELD)).toBe("hud:radardisc");
    // A sprite by itself has a text, which is its texture.
    expect(getSharedField(CARD.slice(1, 2), TEXT_FIELD)).toBe("hud:radardisc");
  });

  it("should share a value among themselves, whatever the others keep", () => {
    expect(getSharedField(CARD, NUMBER_FIELDS.vehicleColor1)).toBe(3);
    expect(getSharedField(CARD, NUMBER_FIELDS.letterX)).toBe(CARD[2]?.letterSize.x);
    expect(getSharedField([...CARD, createTextDraw({ id: "bus", name: "bus", font: EFont.PREVIEW, preview: { model: 431 } })], NUMBER_FIELDS.model)).toBe(MIXED);
  });

  it("should be the only ones a change changes, as one step under its name", () => {
    changeField(NUMBER_FIELDS.model, toSetEdit(NUMBER_FIELDS.model, 415));

    expect([read("car").preview.model, read("name").preview.model]).toEqual([415, CARD[2]?.preview.model]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Change model");

    changeField(TEXT_FIELD, toSetEdit(TEXT_FIELD, "Cheetah"));

    expect(["car", "icon", "name", "price"].map(id => read(id).text)).toEqual([CARD[0]?.text, "hud:radardisc", "Cheetah", "Cheetah"]);
  });

  it("should be the only ones a gesture changes", () => {
    const { beginGesture, commitGesture } = useDocumentStore.getState();

    beginGesture("Rotate model");
    updateFieldGesture(NUMBER_FIELDS.rotationZ, toSetEdit(NUMBER_FIELDS.rotationZ, 90));
    commitGesture();

    expect([read("car").preview.rotation.z, read("price").preview.rotation.z]).toEqual([90, 0]);
  });
});
