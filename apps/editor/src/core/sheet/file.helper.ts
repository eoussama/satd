import { useDocumentStore } from "../../state/document.state.ts";
import { copyText } from "../clipboard/text.helper.ts";
import { SHEET_FILE } from "../consts/file.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { saveFile, toFileName } from "../file/file.helper.ts";
import { notify } from "../toast/toast.helper.ts";
import { loadEngine } from "./engine.helper.ts";



/**
 * @description
 * Copy the whole text the document is written as to the clipboard
 *
 * @returns A promise that settles once the clipboard has it, or the user was told that it does not
 */
export async function copyAsText(): Promise<void> {
  const engine = await loadEngine();

  if (engine !== null) {
    await copyText(engine.readText(), "Copied the document as text");
  }
}

/**
 * @description
 * Save the text the document is written as to a file of its own. The project stays tied to the file it is tied to:
 * a file of text has the document and none of what the editor keeps beside it.
 *
 * @returns A promise that settles once the file is saved, or the user gave up or was told that it could not be
 */
export async function saveAsText(): Promise<void> {
  const engine = await loadEngine();

  if (engine === null) {
    return;
  }

  const name = toFileName(useDocumentStore.getState().history.present.state.name, SHEET_FILE);
  const [error, saved] = await saveFile(SHEET_FILE, name, engine.readText(), null);

  if (error !== null) {
    notify(`${name} could not be saved. ${error.message}`, { tone: EToastTone.ERROR });
  }
  else if (saved !== null) {
    notify(`Saved to ${saved.name}`);
  }
}
