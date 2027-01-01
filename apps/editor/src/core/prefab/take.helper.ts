import { t } from "@satd/language";
import { askForPart } from "../app/ask.helper.ts";
import { PREFAB_IMPORT_PART } from "../consts/part.const.ts";



/**
 * @description
 * Take the prefabs of a text in, as the one of a file or one that was pasted. What does it is loaded for that, and what is wrong is said.
 *
 * @param text - The text, which is not trusted
 * @param from - What it came in, such as the name of a file
 * @returns A promise that settles with the ids of the prefabs that are here now of those in it
 */
export async function takePrefabText(text: string, from: string): Promise<ReadonlyArray<string>> {
  const importer = await askForPart(PREFAB_IMPORT_PART, t("prefab.whatTakesPrefabsIn"), () => void takePrefabText(text, from));

  return importer === null ? [] : importer.importPrefabText(text, from);
}
