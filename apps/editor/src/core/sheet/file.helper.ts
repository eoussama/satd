import { useDocumentStore } from "../../state/document.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { copyTextLater } from "../clipboard/text.helper.ts";
import { SHEET_FILE } from "../consts/file.const.ts";
import { GUIDE_PART } from "../consts/part.const.ts";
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
  return copyTextLater(async () => {
    const engine = await loadEngine();

    return engine === null ? null : { text: engine.readText(), said: "Copied the document as text" };
  });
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

/**
 * @description
 * Copy the guide that tells an AI chat how to write a screen as text, to be pasted there as the first thing.
 * Once the document has a TextDraw its text comes with it, for the chat to change it.
 *
 * @returns A promise that settles once the clipboard has it, or the user was told that it does not
 */
export async function copyGuide(): Promise<void> {
  const isEmpty = useDocumentStore.getState().history.present.state.textdraws.length === 0;

  return copyTextLater(async () => {
    const guide = await askForPart(GUIDE_PART, "The guide");
    const engine = guide === null || isEmpty ? null : await loadEngine();

    if (guide === null || (!isEmpty && engine === null)) {
      return null;
    }

    return {
      text: guide.buildGuide(engine?.readText() ?? null),
      said: isEmpty ? "Copied the guide. Paste it into an AI chat, and say what you want." : "Copied the guide with the text of this screen. Paste it into an AI chat, and say what you want.",
    };
  });
}
