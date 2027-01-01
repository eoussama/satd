import type { IPalette } from "@satd/model";

import type { ICopy } from "../types/copy.type.ts";

import { t } from "@satd/language";
import { copyMade } from "../clipboard/text.helper.ts";
import { ENGINE_PART } from "../consts/part.const.ts";
import { loadEngine } from "../sheet/engine.helper.ts";



/**
 * @description
 * Copy a palette as text, as it stands in the text of a document, to be sent to someone who pastes it in the editor or gives it to an AI chat
 *
 * @param palette - The palette
 * @returns A promise that settles once the clipboard has it, or the user was told that it does not
 */
export async function copyPalette(palette: IPalette): Promise<void> {
  const write = (text: string): ICopy => ({ text, said: t("palette.copiedNameAsTextPastedInSatd", { name: palette.name }) });
  const engine = ENGINE_PART.get();

  return copyMade(() => engine !== null ? write(engine.printPalette(palette)) : loadEngine().then(loaded => loaded === null ? null : write(loaded.printPalette(palette))));
}
