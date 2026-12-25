import type { IDefinitionFile } from "@satd/models";

import type { IModelTable } from "../types/index.ts";



/**
 * @description
 * Give the key the game finds a model, a texture dictionary or a texture by: its name with the letters a to z
 * brought to capitals, and every other character as it is. Two names with the same key are one name to the game.
 * See "How a file is found" in docs/models.md.
 *
 * @param name - The name
 * @returns The key of the name
 */
export function toNameKey(name: string): string {
  return name.replace(/[a-z]/g, letter => letter.toUpperCase());
}

/**
 * @description
 * Put what the definition files say together, in the order the game reads them:
 * a model number or a dictionary that a later file declares again takes what the later file says.
 * See "Definition files" in docs/models.md.
 *
 * @param files - The definition files, in the order the game's lists name them
 * @returns What each model number is, and the parent of each texture dictionary that has one
 */
export function toModelTable(files: ReadonlyArray<IDefinitionFile>): IModelTable {
  return {
    models: new Map(files.flatMap(file => file.models.map(model => [model.id, model]))),
    parents: new Map(files.flatMap(file => file.parents.map(parent => [toNameKey(parent.name), toNameKey(parent.parentName)]))),
  };
}
