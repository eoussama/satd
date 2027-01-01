import type { TNullable } from "@eoussama/core";

import type { ICopy } from "../types/copy.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { copyMade } from "../clipboard/text.helper.ts";
import { SHEET_FILE } from "../consts/file.const.ts";
import { ENGINE_PART, GUIDE_PART } from "../consts/part.const.ts";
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
  const write = (text: string): ICopy => ({ text, said: t("sheet.copiedTheDocumentAsText") });
  const engine = ENGINE_PART.get();

  return copyMade(() => engine !== null ? write(engine.readText()) : loadEngine().then(loaded => loaded === null ? null : write(loaded.readText())));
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
    notify(t("sheet.nameCouldNotBeSavedMessage", { name, message: error.message }), { tone: EToastTone.ERROR });
  }
  else if (saved !== null) {
    notify(t("sheet.file.savedToName", { name: saved.name }));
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

  /**
   * @description
   * Make the guide of what is loaded
   *
   * @param guide - What the guide is in
   * @param engine - What writes the text of the document, or null for one with nothing in it
   * @returns The guide, and what is said once the clipboard has it
   */
  const write = (guide: typeof import("./guide.helper.ts"), engine: TNullable<typeof import("./sync.helper.ts")>): ICopy => ({
    text: guide.buildGuide(isEmpty ? null : engine?.readText() ?? null),
    said: isEmpty ? t("sheet.copiedTheGuidePasteItIntoAn") : t("sheet.copiedTheGuideWithTheTextOf"),
  });

  /**
   * @description
   * Load what the guide needs, and make it
   *
   * @returns The guide, or null when something of it could not be loaded, which the user was told of
   */
  const load = async (): Promise<TNullable<ICopy>> => {
    const guide = await askForPart(GUIDE_PART, t("sheet.file.theGuide"));
    const engine = guide === null || isEmpty ? null : await loadEngine();

    return guide === null || (!isEmpty && engine === null) ? null : write(guide, engine);
  };

  return copyMade(() => {
    const [guide, engine] = [GUIDE_PART.get(), ENGINE_PART.get()];

    return guide !== null && (isEmpty || engine !== null) ? write(guide, engine) : load();
  });
}
