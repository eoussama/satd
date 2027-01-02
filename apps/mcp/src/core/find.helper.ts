import type { TModelGroup } from "@satd/catalog";

import { CATALOG_MODELS, EModelGroup, NAMED_COLORS, searchModels, SPRITE_LIBRARIES, VEHICLE_COLORS } from "@satd/catalog";
import { formatSheetColor } from "@satd/dsl";
import { ICON_WORDS } from "../consts/index.ts";



/**
 * @description
 * Something of the game that was found
 */
export interface IGameThing {

  /**
   * @description
   * What is written in a screen for it
   */
  readonly value: string;

  /**
   * @description
   * What it is
   */
  readonly about: string;
}

/**
 * @description
 * The words each group of models is looked for with as a whole
 */
const GROUP_WORDS: Readonly<Record<TModelGroup, ReadonlyArray<string>>> = {
  [EModelGroup.SKIN]: ["skin", "skins", "person", "people", "player", "ped"],
  [EModelGroup.VEHICLE]: ["vehicle", "vehicles", "car", "cars"],
  [EModelGroup.WEAPON]: ["weapon", "weapons", "gun", "guns"],
  [EModelGroup.COMPONENT]: ["component", "components", "tuning"],
  [EModelGroup.OBJECT]: ["object", "objects"],
  [EModelGroup.SAMP_OBJECT]: ["samp object", "samp objects"],
};

/**
 * @description
 * Split what is looked for into its words
 *
 * @param words - What is looked for
 * @returns The words, in small letters
 */
function split(words: string): Array<string> {
  return words.toLowerCase().split(/[\s,]+/).filter(word => word !== "");
}

/**
 * @description
 * Find pictures of the game by their name, and by what they show where the name does not say it
 *
 * @param words - What is looked for. One of the words is enough, and what has more of them comes first.
 * @returns The pictures, all of them where nothing is looked for
 */
export function findPictures(words: string): ReadonlyArray<IGameThing> {
  const wanted = split(words);
  const all = SPRITE_LIBRARIES.flatMap(({ name, textures }) => textures.map(texture => `${name}:${texture}`));

  return all
    .map((value) => {
      const about = ICON_WORDS.get(value) ?? "";
      const [name, own] = [value.toLowerCase(), about.split(" ")];

      return { value, about, rank: wanted.reduce((sum, word) => sum + (own.includes(word) ? 3 : name.includes(word) ? 2 : about.includes(word) ? 1 : 0), 0) };
    })
    .filter(({ rank }) => wanted.length === 0 || rank > 0)
    .toSorted((first, second) => second.rank - first.rank)
    .map(({ about, value }) => ({ value, about }));
}

/**
 * @description
 * Find models by their name or their number
 *
 * @param words - What is looked for
 * @returns The models
 */
export function findModels(words: string): ReadonlyArray<IGameThing> {
  const [group] = Object.values(EModelGroup).filter(one => GROUP_WORDS[one].includes(words.trim().toLowerCase()));
  const found = group === undefined ? searchModels(words, CATALOG_MODELS) : CATALOG_MODELS.filter(model => model.group === group);

  return found.map(({ group, id, modelName, name }) => ({ value: String(id), about: [name, group, modelName].filter(text => text !== "").join(", ") }));
}

/**
 * @description
 * Find the colors that have a name, and the paint numbers of vehicles, which are found by their number and by what they are
 *
 * @param words - What is looked for
 * @returns The colors
 */
export function findColors(words: string): ReadonlyArray<IGameThing> {
  const wanted = split(words);

  return [
    ...NAMED_COLORS.filter(({ name }) => wanted.every(word => name.toLowerCase().includes(word))).map(({ color, name }) => ({ value: formatSheetColor(color), about: name })),
    ...VEHICLE_COLORS.map((color, index) => ({ value: String(index), about: `vehicle paint ${formatSheetColor(color)}` })).filter(({ about, value }) => wanted.every(word => /^\d+$/.test(word) ? word === value : about.toLowerCase().includes(word))),
  ];
}
