import { useDocumentStore } from "../../state/document.state.ts";
import { copyText } from "../clipboard/text.helper.ts";
import { PAWN_FILE } from "../consts/file.const.ts";
import { downloadFile, toFileName } from "../file/file.helper.ts";
import { formatCount } from "../project/time.helper.ts";
import { readScript } from "./live.helper.ts";
import { toScriptContent } from "./script.helper.ts";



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
  const { code, textdraws } = readScript();

  return copyText(code, `Copied the code of ${formatCount(textdraws.length)}`);
}

/**
 * @description
 * Download the Pawn code as everything is now, as a script named after the project, in the bytes its letters need
 */
export function downloadScript(): void {
  const { code, settings } = readScript();

  downloadFile(PAWN_FILE, toFileName(useDocumentStore.getState().history.present.state.name, PAWN_FILE), toScriptContent(code, settings.pawn.accents));
}
