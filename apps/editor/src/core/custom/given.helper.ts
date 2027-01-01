import type { TNullable } from "@eoussama/core";

import { t } from "@satd/language";



/**
 * @description
 * The two files of a custom model as far as the user has handed them over
 */
export interface IGivenFiles {

  /**
   * @description
   * The model file, or null while it was not given
   */
  readonly shape: TNullable<File>;

  /**
   * @description
   * The texture dictionary, or null while it was not given
   */
  readonly textures: TNullable<File>;
}

/**
 * @description
 * The two files before either was given
 */
export const NO_FILES: IGivenFiles = { shape: null, textures: null };

/**
 * @description
 * Take files the user chose or dropped for a custom model, each for what its extension says it is.
 * Of two of a kind the last one counts, and what was given before stays for a kind that is not among them.
 *
 * @param given - What was given before
 * @param files - The files
 * @returns The two files then, and what is said of the ones that are neither, or null when there is none
 */
export function sortFiles(given: IGivenFiles, files: Iterable<File>): readonly [given: IGivenFiles, refused: TNullable<string>] {
  const list = Array.from(files);
  const find = (extension: string): TNullable<File> => list.findLast(file => file.name.toLowerCase().endsWith(extension)) ?? null;
  const shape = find(".dff");
  const textures = find(".txd");
  const [other] = list.filter(file => !/\.(?:dff|txd)$/i.test(file.name));

  return [
    { shape: shape ?? given.shape, textures: textures ?? given.textures },
    other === undefined ? null : t("custom.nameIsNeitherAModelFileDff", { name: other.name }),
  ];
}
