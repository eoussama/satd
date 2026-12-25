import type { TNullable } from "@eoussama/core";
import type { TModelDefinition } from "@satd/models";

import type { TPreviewKind } from "../enums/index.ts";



/**
 * @description
 * What the definition files say together, as the game holds it once it has read them all:
 * what each model number is, and where the game goes on looking for a texture a dictionary does not have
 */
export interface IModelTable {

  /**
   * @description
   * The definition of each model number. A number a later file declares again has the later definition.
   * The custom models of a server are in it under their own numbers: an object below 0, a skin above 20000.
   */
  readonly models: ReadonlyMap<number, TModelDefinition>;

  /**
   * @description
   * The parent of each texture dictionary that has one, both by the key of their names
   */
  readonly parents: ReadonlyMap<string, string>;
}

/**
 * @description
 * What the client draws for the model number of a preview
 */
export interface IPreviewSubject {

  /**
   * @description
   * What the client draws the number as
   */
  readonly kind: TPreviewKind;

  /**
   * @description
   * The number of the model that is drawn. It is the number of the preview as the client reads it,
   * unless the client draws another model in its place: the engine of a train for its carriage,
   * and the placeholder for an object it cannot show.
   */
  readonly model: number;

  /**
   * @description
   * The definition of the model that is drawn, or null when the definition files have none of its kind.
   * Nothing can be drawn without it: it names the files the model is made from.
   */
  readonly definition: TNullable<TModelDefinition>;
}

/**
 * @description
 * The files a preview is made from, each by its name without the extension.
 * The game finds a file in its archives by that name, without regard to the case of the letters a to z.
 */
export interface IPreviewFiles {

  /**
   * @description
   * The name of the model file, which has the extension dff
   */
  readonly modelName: string;

  /**
   * @description
   * The names of the texture dictionaries, which have the extension txd, in the order the game looks
   * for a texture in them. For a vehicle that is the dictionary all vehicles share and then its own.
   * For anything else it is the model's own dictionary, then the parent of that one, and so on up.
   */
  readonly dictionaryNames: ReadonlyArray<string>;
}
