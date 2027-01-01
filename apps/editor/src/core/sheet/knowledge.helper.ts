import type { ISheetKnowledge } from "../types/sheet.type.ts";

import { CATALOG_MODELS, SPRITE_LIBRARIES } from "@satd/catalog";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useModelStore } from "../../state/model.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { getCustomName, toCustomLibrary } from "../custom/entry.helper.ts";
import { readLibrary } from "../game/libraries.helper.ts";
import { requestModelNames } from "../model/name.helper.ts";
import { toSpriteText } from "../sprite/sprite.helper.ts";



/**
 * @description
 * The textures of the libraries every player has, by what people know of them
 */
const KNOWN_SPRITES: ReadonlyArray<string> = SPRITE_LIBRARIES.flatMap(({ name, textures }) => textures.map(texture => toSpriteText(name, texture)));

/**
 * @description
 * When the game was read whose libraries were asked for last, or null when none was
 */
let asked: number | null = null;

/**
 * @description
 * The textures of the libraries of the user's own game, as far as they were read
 */
let own: ReadonlyArray<string> = [];

/**
 * @description
 * Read the libraries of the user's game one after the other, once for a game, so that a sprite can be offered whatever the game has.
 * Each is known as soon as it is read.
 *
 * @returns A promise that settles once all are read
 */
export async function requestSprites(): Promise<void> {
  const { game } = useGameStore.getState();

  if (game === null || asked === game.readAt) {
    return;
  }

  const { readAt } = game;
  const libraries = [...useCustomStore.getState().customs.map(custom => toCustomLibrary(custom.model)), ...game.libraries.map(library => library.name)];

  asked = readAt;
  own = [];

  for (const library of libraries) {
    const { textures } = await readLibrary(library);

    if (asked !== readAt) {
      return;
    }

    own = [...own, ...textures.map(texture => toSpriteText(library, texture.name))];
  }
}

/**
 * @description
 * Tell what the text can name that is not in it: the textures of the game and the models, those people have names for,
 * the ones of the project, and what the user's own game calls the others, and the palettes of the browser that the project does not have.
 * What is not known of the user's game yet is asked for.
 *
 * @returns The textures, the models and the palettes, and whether the project is a prefab
 */
export function readKnowledge(): ISheetKnowledge {
  const customs = useCustomStore.getState().customs.map(custom => ({ id: custom.model, name: getCustomName(custom) }));
  const known = new Set(CATALOG_MODELS.map(model => model.id));
  const there = new Set(useDocumentStore.getState().history.present.state.palettes.map(({ id }) => id));
  const palettes = usePaletteStore.getState().palettes.filter(({ id }) => !there.has(id));
  const names = [...useModelStore.getState().names].filter(([id]) => !known.has(id)).map(([id, name]) => ({ id, name }));

  requestModelNames();
  void requestSprites();

  // A library is known by the same name whatever its letter case, and is as the user's game has it where that is known.
  const read = new Set(own.map(sprite => sprite.toLowerCase()));

  return { sprites: [...own, ...KNOWN_SPRITES.filter(sprite => !read.has(sprite.toLowerCase()))], models: [...customs, ...CATALOG_MODELS, ...names], palettes, isPrefab: useProjectStore.getState().prefab !== null };
}
