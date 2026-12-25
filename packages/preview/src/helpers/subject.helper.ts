import type { TNullable } from "@eoussama/core";
import type { TModelDefinition, TModelKind } from "@satd/models";

import type { IModelTable, IPreviewFiles, IPreviewSubject } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EModelKind } from "@satd/models";

import { FIRST_OBJECT_MODEL, FIRST_VEHICLE_MODEL, FIRST_WEAPON_MODEL, LAST_VEHICLE_MODEL, LAST_WEAPON_MODEL, MAX_SKIN_MODEL, PLACEHOLDER_MODEL, REPLACED_OBJECT_MODELS, REPLACED_VEHICLE_MODELS, VEHICLE_DICTIONARY } from "../consts/index.ts";
import { EPreviewKind } from "../enums/index.ts";
import { toNameKey } from "./table.helper.ts";



/**
 * @description
 * The kinds of model the client draws as an object: an object, which is one atomic,
 * and the three kinds of clump it draws whole
 */
const OBJECT_KINDS: ReadonlySet<TModelKind> = new Set([EModelKind.OBJECT, EModelKind.TIMED_OBJECT, EModelKind.WEAPON, EModelKind.CLUMP, EModelKind.ANIMATED_CLUMP]);

/**
 * @description
 * Find the definition of a model number, if it is of a kind the client can draw the number as
 *
 * @param table - What the definition files say
 * @param model - The model number
 * @param kinds - The kinds of model the number may be
 * @returns The definition, or null when there is none of those kinds
 */
function findDefinition(table: IModelTable, model: number, kinds: ReadonlySet<TModelKind>): TNullable<TModelDefinition> {
  const definition = table.models.get(model);

  return isDefined(definition) && kinds.has(definition.kind) ? definition : null;
}

/**
 * @description
 * Decide what the client draws for the model number of a preview, by the tests it makes in its own order.
 * It reads the number as a signed 16-bit value. A number from 0 to 30000 that the definition files declare as a skin
 * is a skin. Otherwise 400 to 611 is a vehicle, and the carriages 569 and 570 are drawn as the engines 537 and 538.
 * Otherwise 321 to 373, 615 or more and anything below 0 is an object, for which the placeholder 18631 is drawn
 * when it has no definition or is one of the four objects the client never previews. Anything else is never drawn.
 * A number of 20000 or more that is no skin reads past the game's table of models, which crashed the original client
 * when it was tried. Here it is an object without a definition like any other.
 * See "Which models" in docs/rendering/previews.md and "Which kind" in docs/models.md.
 *
 * @param model - The model number of the preview
 * @param table - What the definition files say, the custom models of a server included
 * @returns What is drawn: its kind, the number of the model and its definition
 */
export function resolvePreview(model: number, table: IModelTable): IPreviewSubject {
  const id = (model << 16) >> 16;
  const skin = id >= 0 && id <= MAX_SKIN_MODEL ? findDefinition(table, id, new Set([EModelKind.SKIN])) : null;

  if (isDefined(skin)) {
    return { kind: EPreviewKind.SKIN, model: id, definition: skin };
  }

  if (id >= FIRST_VEHICLE_MODEL && id <= LAST_VEHICLE_MODEL) {
    const vehicle = REPLACED_VEHICLE_MODELS.get(id) ?? id;

    return { kind: EPreviewKind.VEHICLE, model: vehicle, definition: findDefinition(table, vehicle, new Set([EModelKind.VEHICLE])) };
  }

  if ((id >= FIRST_WEAPON_MODEL && id <= LAST_WEAPON_MODEL) || id >= FIRST_OBJECT_MODEL || id < 0) {
    const definition = REPLACED_OBJECT_MODELS.has(id) ? null : findDefinition(table, id, OBJECT_KINDS);

    return isDefined(definition)
      ? { kind: EPreviewKind.OBJECT, model: id, definition }
      : { kind: EPreviewKind.OBJECT, model: PLACEHOLDER_MODEL, definition: findDefinition(table, PLACEHOLDER_MODEL, OBJECT_KINDS) };
  }

  return { kind: EPreviewKind.NONE, model: id, definition: null };
}

/**
 * @description
 * List the texture dictionaries the game looks in for a texture of a model that is no vehicle:
 * the model's own, then the parent of that one, and so on up. A dictionary that comes around to one
 * that is already listed ends the list.
 *
 * @param name - The name of the model's own dictionary
 * @param table - What the definition files say
 * @returns The names of the dictionaries, in the order the game looks in them
 */
function listDictionaries(name: string, table: IModelTable): ReadonlyArray<string> {
  const names: Array<string> = [];
  const seen = new Set<string>();
  let next: string | undefined = name;

  while (isDefined(next) && !seen.has(toNameKey(next))) {
    names.push(next);
    seen.add(toNameKey(next));
    next = table.parents.get(toNameKey(next));
  }

  return names;
}

/**
 * @description
 * List the files a preview is made from, so that they can be fetched before it is rendered:
 * the model file, and the texture dictionaries the game looks in for its textures, in the order it looks in them.
 * A vehicle's textures are looked for in the dictionary all vehicles share and then in its own, and in no parent.
 * Those of anything else are looked for in the model's own dictionary and then up through its parents.
 * A model needs more than these two kinds of file, which its definition names or which belong to its kind:
 * an object its collision model, a vehicle its line of the handling file, a skin the animation of its group.
 * See "The textures of a model" in docs/models.md.
 *
 * @param subject - What the client draws for the model number of a preview
 * @param table - What the definition files say
 * @returns The names of the files, or null when nothing is drawn or the model has no definition
 */
export function listPreviewFiles(subject: IPreviewSubject, table: IModelTable): TNullable<IPreviewFiles> {
  const { definition } = subject;

  if (isNil(definition)) {
    return null;
  }

  return {
    modelName: definition.modelName,
    dictionaryNames: definition.kind === EModelKind.VEHICLE
      ? [VEHICLE_DICTIONARY, definition.dictionaryName]
      : listDictionaries(definition.dictionaryName, table),
  };
}
