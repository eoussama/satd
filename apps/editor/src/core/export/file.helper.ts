import { useDocumentStore } from "../../state/document.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { copyTextLater } from "../clipboard/text.helper.ts";
import { PAWN_FILE } from "../consts/file.const.ts";
import { WRITER_PART } from "../consts/part.const.ts";
import { downloadFile, toFileName } from "../file/file.helper.ts";
import { formatCount } from "../project/time.helper.ts";



/**
 * @description
 * What writes the code, as it is called when it could not be loaded
 */
const WRITER = "The Pawn export";

/**
 * @description
 * Check if the document has a TextDraw, without which there is no code
 *
 * @returns True if it has, false otherwise
 */
export function hasScript(): boolean {
  return useDocumentStore.getState().history.present.state.textdraws.length > 0;
}

/**
 * @description
 * Copy the Pawn code to the clipboard as everything is now, and say how much it is of: only what is selected may be written
 *
 * @returns A promise that settles once the clipboard has it, or the user was told that it does not
 */
export async function copyScript(): Promise<void> {
  return copyTextLater(async () => {
    const writer = await askForPart(WRITER_PART, WRITER);

    if (writer === null) {
      return null;
    }

    const { code, textdraws } = writer.readScript();

    return { text: code, said: `Copied the code of ${formatCount(textdraws.length)}` };
  });
}

/**
 * @description
 * Download the Pawn code as everything is now, as a script named after the project, in the bytes its letters need
 *
 * @returns A promise that settles once the browser has it, or the user was told that it could not be written
 */
export async function downloadScript(): Promise<void> {
  const writer = await askForPart(WRITER_PART, WRITER);

  if (writer !== null) {
    downloadFile(PAWN_FILE, toFileName(useDocumentStore.getState().history.present.state.name, PAWN_FILE), writer.readScriptContent());
  }
}
