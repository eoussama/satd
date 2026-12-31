import { askForPart } from "../app/ask.helper.ts";
import { PREFAB_IMPORT_PART } from "../consts/part.const.ts";



/**
 * @description
 * Take the prefabs of a text in, as the one of a file or one that was pasted, once what does so is loaded, which few ever need.
 * That it could not be loaded is said, and so is what is wrong with the text.
 *
 * @param text - The text, which is not trusted
 * @param from - What it came in, such as the name of a file
 * @returns A promise that settles once they are taken in or refused
 */
export async function takePrefabText(text: string, from: string): Promise<void> {
  const part = await askForPart(PREFAB_IMPORT_PART, "What takes prefabs in", () => void takePrefabText(text, from));

  await part?.importPrefabText(text, from);
}
