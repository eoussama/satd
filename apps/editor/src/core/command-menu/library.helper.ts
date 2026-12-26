import type { TNullable } from "@eoussama/core";
import type { ICatalogModel } from "@satd/catalog";

import type { IMenuItem, IMenuOption, TMenuMark } from "../types/menu.type.ts";

import { SPRITE_LIBRARIES } from "@satd/catalog";
import { splitSpriteText } from "@satd/model";

import { useCustomStore } from "../../state/custom.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useMenuStore } from "../../state/menu.state.ts";
import { useModelStore } from "../../state/model.state.ts";
import { addNewTextDraw } from "../commands/create.helper.ts";
import { NO_VEHICLE_COLOR } from "../consts/vehicle.const.ts";
import { toCustomLibrary, toCustomModels } from "../custom/entry.helper.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EMenuMark } from "../enums/menu-mark.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { readLibrary } from "../game/libraries.helper.ts";
import { requestModelNames } from "../model/name.helper.ts";
import { formatModel, isVehicleNumber } from "../model/number.helper.ts";
import { buildShelves } from "../model/shelf.helper.ts";
import { toSpriteText } from "../sprite/sprite.helper.ts";



/**
 * @description
 * Remember what was made of some things for as long as they are the very same ones: a list of thousands of models is made once,
 * and not with every letter that is typed
 *
 * @param from - Reads what it is made of
 * @param make - Makes it
 * @returns What gives it, made anew once any of what it is made of is another
 */
export function remember<T>(from: () => ReadonlyArray<unknown>, make: () => T): () => T {
  let last: TNullable<{ readonly parts: ReadonlyArray<unknown>; readonly made: T }> = null;

  return () => {
    const parts = from();

    if (last === null || last.parts.length !== parts.length || last.parts.some((part, index) => part !== parts[index])) {
      last = { parts, made: make() };
    }

    return last.made;
  };
}

/**
 * @description
 * The textures of the libraries every player has, by what a sprite names each with
 */
const KNOWN_SPRITES: ReadonlyArray<string> = SPRITE_LIBRARIES.flatMap(({ name, textures }) => textures.map(texture => toSpriteText(name, texture)));

/**
 * @description
 * Which libraries were asked for last, or an empty text when none was
 */
let asked = "";

/**
 * @description
 * Ask for what is known only of the user's own game: what it calls its models, and the textures its libraries hold.
 * The libraries are read one after the other, once for a game, and each is in the menu as soon as it is read.
 *
 * @returns A promise that settles once all of them are read
 */
export async function requestLibraries(): Promise<void> {
  const { game } = useGameStore.getState();
  const libraries = [...useCustomStore.getState().customs.map(custom => toCustomLibrary(custom.model)), ...game?.libraries.map(library => library.name) ?? []];
  const now = game === null ? "" : `${game.readAt} ${game.archives} ${libraries.join(" ")}`;
  const { know } = useMenuStore.getState();

  requestModelNames();

  if (now === asked) {
    return;
  }

  let sprites: ReadonlyArray<string> = [];

  asked = now;
  know(sprites);

  for (const library of now === "" ? [] : libraries) {
    const { textures } = await readLibrary(library);

    // The game is another one by now, and is asked for by whoever found that out.
    if (asked !== now) {
      return;
    }

    if (textures.length > 0) {
      sprites = [...sprites, ...textures.map(texture => toSpriteText(library, texture.name))];
      know(sprites);
    }
  }
}

/**
 * @description
 * List every model there is to show: the custom ones of the project, those people have a name for, and what the user's own game has beside them
 */
export const listModels: () => ReadonlyArray<ICatalogModel> = remember(
  () => [useModelStore.getState().names, useCustomStore.getState().customs],
  () => buildShelves(useModelStore.getState().names, toCustomModels(useCustomStore.getState().customs))[0]?.models ?? [],
);

/**
 * @description
 * List every texture a sprite can show, by what it is named with: those of the user's own game as far as they were read,
 * and those every player has. A library goes by the same name whatever its letter case, and is as the user's game has it where that is known.
 */
export const listSprites: () => ReadonlyArray<string> = remember(
  () => [useMenuStore.getState().sprites],
  () => {
    const { sprites } = useMenuStore.getState();
    const own = new Set(sprites.map(sprite => sprite.toLowerCase()));

    return [...new Set([...sprites, ...KNOWN_SPRITES.filter(sprite => !own.has(sprite.toLowerCase()))])];
  },
);

/**
 * @description
 * Tell which picture a texture is shown with in the menu
 *
 * @param text - What a sprite names it with
 * @returns The picture
 */
function toSpriteMark(text: string): TMenuMark | undefined {
  const name = splitSpriteText(text);

  return name === null ? undefined : { kind: EMenuMark.SPRITE, library: name.library, texture: name.texture };
}

/**
 * @description
 * Tell what else a model is found by: what the game calls it, and the other names people have for it
 *
 * @param model - The model
 * @returns The names, with a comma between them
 */
function toModelWords(model: ICatalogModel): string {
  return [model.modelName, ...model.aliases].filter(name => name.toLowerCase() !== model.name.toLowerCase()).join(", ");
}

/**
 * @description
 * Make what lists every model as a value to pick
 *
 * @param set - Sets a model
 * @param show - Shows a model on the canvas without setting it
 * @returns What lists them, made once for as long as the models are the same
 */
export function toModelOptions(set: (model: number) => void, show: (model: number) => void): () => ReadonlyArray<IMenuOption> {
  return remember(() => [listModels()], () => listModels().map(model => ({
    id: String(model.id),
    label: formatModel(model.id, model.name),
    words: toModelWords(model),
    mark: { kind: EMenuMark.MODEL, model: model.id },
    set: () => set(model.id),
    show: () => show(model.id),
  })));
}

/**
 * @description
 * Make what lists every texture as a value to pick
 *
 * @param set - Sets a texture, by what a sprite names it with
 * @param show - Shows a texture on the canvas without setting it
 * @returns What lists them, made once for as long as the textures are the same
 */
export function toSpriteOptions(set: (text: string) => void, show: (text: string) => void): () => ReadonlyArray<IMenuOption> {
  return remember(() => [listSprites()], () => listSprites().map(text => ({ id: text, label: text, mark: toSpriteMark(text), set: () => set(text), show: () => show(text) })));
}

/**
 * @description
 * List every model as something to put on the canvas: a new model preview that shows it, in the middle of what is looked at.
 * The colors a new preview paints a vehicle with are left out for a model that is none.
 */
export const listModelItems: () => ReadonlyArray<IMenuItem> = remember(() => [listModels()], () => listModels().map(model => ({
  id: `model:${model.id}`,
  title: formatModel(model.id, model.name),
  group: EMenuGroup.MODELS,
  words: toModelWords(model),
  mark: { kind: EMenuMark.MODEL, model: model.id },
  run: () => addNewTextDraw(ETextDrawKind.PREVIEW, textdraw => ({
    ...textdraw,
    preview: { ...textdraw.preview, model: model.id, vehicleColors: isVehicleNumber(model.id) ? textdraw.preview.vehicleColors : [NO_VEHICLE_COLOR, NO_VEHICLE_COLOR] },
  })),
  said: () => `Added a model preview of ${formatModel(model.id, model.name)}`,
})));

/**
 * @description
 * List every texture as something to put on the canvas: a new sprite that shows it, in the middle of what is looked at
 */
export const listSpriteItems: () => ReadonlyArray<IMenuItem> = remember(() => [listSprites()], () => listSprites().map(text => ({
  id: `sprite:${text}`,
  title: text,
  group: EMenuGroup.SPRITES,
  mark: toSpriteMark(text),
  run: () => addNewTextDraw(ETextDrawKind.SPRITE, textdraw => ({ ...textdraw, text })),
  said: () => `Added the sprite ${text}`,
})));
