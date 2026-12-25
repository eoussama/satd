import type { TResult } from "@eoussama/core";

import type { IOpenedFile } from "../types/file.type.ts";
import type { IProject } from "../types/project.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { SHEET_FILE } from "../consts/file.const.ts";
import { SHEET_MAX_LENGTH } from "../consts/sheet.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { createProject } from "../project/project.helper.ts";
import { loadEngine } from "./engine.helper.ts";



/**
 * @description
 * Check if a file is one a document is written as text in, by what its name ends with
 *
 * @param name - What the file is called
 * @returns True if it is, false otherwise
 */
export function isSheetFile(name: string): boolean {
  return name.toLowerCase().endsWith(SHEET_FILE.extension);
}

/**
 * @description
 * Make a project of a file of text, which keeps the text as it is: its comments, its groups and its named values.
 * The document is called what the text calls it, or else what the file is. A text with things wrong with it is taken all the same,
 * and what is wrong is told where the text shows. One in which nothing can be read is refused.
 *
 * @param file - The file, as it was read
 * @returns A promise that settles with the project, or with an error that says why there is none
 */
export async function readSheetFile(file: Pick<IOpenedFile, "name" | "text">): Promise<TResult<Error, IProject>> {
  if (file.text.length > SHEET_MAX_LENGTH) {
    return [new Error("It is too large to be the text of a document."), null];
  }

  const engine = await loadEngine();
  const source = file.text.replaceAll(/\r\n?/g, "\n");
  const document = engine?.readDocument(source, file.name.slice(0, -SHEET_FILE.extension.length)) ?? null;

  return document === null ? [new Error("There is no TextDraw in it that can be read."), null] : [null, createProject(document, { sheet: source })];
}

/**
 * @description
 * Show the text of the document, which is what was just opened, in its panel
 */
export function showText(): void {
  const { settings, togglePanel } = useSettingsStore.getState();

  if (settings.panels[EPanel.SHEET].collapsed) {
    togglePanel(EPanel.SHEET);
  }
}
