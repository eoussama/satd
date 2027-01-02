import type { IDisplayList, IPreviewCommand } from "@satd/layout";
import type { IPicture, ISpritePicture } from "@satd/raster";

import type { IDrawnFrom } from "../types/index.ts";

import { ECommandKind } from "@satd/layout";
import { toChannels } from "@satd/model";
import { toSpriteKey } from "@satd/raster";
import { getLetterSheets } from "./letters.helper.ts";



/**
 * @description
 * How many pixels wide and high a picture is that stands in for one of the game
 */
const SIZE = 64;

/**
 * @description
 * Draw a picture that stands in for one of the game
 *
 * @param paint - Gives the color of a pixel, by where it is from 0 to 1: red, green, blue and alpha
 * @returns The picture
 */
function draw(paint: (x: number, y: number) => readonly [number, number, number, number]): ISpritePicture {
  const pixels = new Uint8Array(SIZE * SIZE * 4);

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      pixels.set(paint((x + 0.5) / SIZE, (y + 0.5) / SIZE), (y * SIZE + x) * 4);
    }
  }

  return { width: SIZE, height: SIZE, pixels, hasAlpha: true };
}

/**
 * @description
 * The two pictures nearly every screen is built from, which are a white rectangle and a white disc that leaves a sixth of its picture free on every side
 */
const KNOWN: ReadonlyMap<string, ISpritePicture> = new Map([
  ["ld_spac:white", { ...draw(() => [255, 255, 255, 255]), hasAlpha: false }],
  ["ld_beat:chit", draw((x, y) => [255, 255, 255, Math.round(255 * Math.max(0, Math.min(1, (1 / 3 - Math.hypot(x - 0.5, y - 0.5)) * SIZE + 0.5)))])],
]);

/**
 * @description
 * What stands in for any other picture: a frame with a line from corner to corner, so that it is seen where it is and how large
 */
const UNKNOWN = draw((x, y) => Math.min(x, y, 1 - x, 1 - y) < 0.05 || Math.abs(x - y) < 0.03 || Math.abs(x + y - 1) < 0.03 ? [235, 235, 235, 255] : [120, 130, 150, 110]);

/**
 * @description
 * Get what stands in for a picture of the game that is not there
 *
 * @param key - Its library and its name, as they are looked up by
 * @returns The picture, and whether it looks as the one of the game does
 */
export function standInPicture(key: string): readonly [picture: ISpritePicture, isKnown: boolean] {
  const known = KNOWN.get(key.toLowerCase());

  return [known ?? UNKNOWN, known !== undefined];
}

/**
 * @description
 * Say that pictures show as a crossed frame
 *
 * @param names - What they are called, as they are written in a screen
 * @returns The sentence, or none where there are none
 */
export function tellPictures(names: ReadonlyArray<string>): Array<string> {
  const own = [...new Set(names)];

  return own.length === 0 ? [] : [`These pictures are not here and show as a crossed frame, where the game shows them as themselves: ${own.slice(0, 12).join(", ")}${own.length > 12 ? ` and ${own.length - 12} more` : ""}.`];
}

/**
 * @description
 * The first and the last number of the models that are people, and of those that are vehicles
 */
const PEOPLE = [0, 311] as const;
const VEHICLES = [400, 611] as const;

/**
 * @description
 * Check if a place is in the shape that stands in for a model, each from 0 to 1 across and down
 */
const SHAPES: Readonly<Record<"other" | "person" | "vehicle", (x: number, y: number) => boolean>> = {
  person: (x, y) => Math.hypot((x - 0.5) * 1.1, y - 0.2) < 0.09 || (Math.abs(x - 0.5) < 0.13 && y > 0.31 && y < 0.62) || (Math.abs(Math.abs(x - 0.5) - 0.065) < 0.05 && y >= 0.62 && y < 0.95),
  vehicle: (x, y) => (Math.abs(x - 0.5) < 0.4 && y > 0.48 && y < 0.64) || (y > 0.34 && y <= 0.48 && Math.abs(x - 0.48) < 0.13 + (y - 0.34) * 0.8) || Math.hypot(Math.abs(x - 0.5) - 0.24, y - 0.64) < 0.085,
  other: (x, y) => Math.abs(x - 0.5) + Math.abs(y - 0.5) < 0.3,
};

/**
 * @description
 * Draw what stands in for a model where its own files are not there: a person, a vehicle or a thing, in front of the color the TextDraw gives it
 *
 * @param command - How the game paints it
 * @returns The picture
 */
export function standInModel(command: IPreviewCommand): IPicture {
  const { backgroundColor, preview: { model } } = command;
  const back = toChannels(backgroundColor);
  const isIn = SHAPES[model >= PEOPLE[0] && model <= PEOPLE[1] ? "person" : model >= VEHICLES[0] && model <= VEHICLES[1] ? "vehicle" : "other"];

  return draw((x, y) => isIn(x, y) ? [170, 180, 200, 255] : [back.red, back.green, back.blue, back.alpha]);
}

/**
 * @description
 * Say that models show as a shape
 *
 * @param models - Their numbers
 * @returns The sentence, or none where there are none
 */
export function tellModels(models: ReadonlyArray<number>): Array<string> {
  const own = [...new Set(models)];

  return own.length === 0 ? [] : [`${own.length === 1 ? "Model" : "The models"} ${own.slice(0, 8).join(", ")} ${own.length === 1 ? "shows" : "show"} as a plain shape of a person, a vehicle or a thing. In the game it is the real model, turned and as near as preview-rotation and preview-zoom say, which cannot be judged here.`];
}

/**
 * @description
 * Get what a screen is painted from where the server knows no files of the game. None of it is made from them:
 * the letters are those of an open font, as high as the game's and about as wide, and a picture or a model is a shape where it stands.
 *
 * @param list - What the game paints of it
 * @returns What it is painted from, and what there is to say of that
 */
export function standIn(list: IDisplayList): IDrawnFrom {
  const sprites = new Map<string, ISpritePicture>();
  const previews = new Map<string, IPicture>();
  const unknown: Array<string> = [];
  const models: Array<number> = [];

  for (const command of list.commands) {
    if (command.kind === ECommandKind.PREVIEW) {
      previews.set(command.textdrawId, standInModel(command));
      models.push(command.preview.model);
    }
    else if (command.kind === ECommandKind.SPRITE) {
      const key = toSpriteKey(command.name);
      const [picture, isKnown] = standInPicture(key);

      sprites.set(key, picture);

      if (!isKnown) {
        unknown.push(key);
      }
    }
  }

  return {
    textures: { sheets: getLetterSheets(), sprites, previews, buttons: new Map() },
    notes: [
      "Drawn without the game's files: the letters are stand-ins, as high as the game's and within about a tenth as wide. The person gets the real ones by giving this server the folder of their game, with --game in the settings of their AI app.",
      ...tellPictures(unknown),
      ...tellModels(models),
    ],
  };
}
