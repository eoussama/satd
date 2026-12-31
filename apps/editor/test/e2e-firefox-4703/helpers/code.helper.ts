import type { Locator, Page } from "@playwright/test";

import { expect } from "@playwright/test";



/**
 * @description
 * Find a field of code
 *
 * @param scope - The page, or the part of it the field is in
 * @param label - What the field is called, the one Pawn code is typed in unless given
 * @returns The field
 */
export function codeField(scope: Page | Locator, label: string = "Pawn code"): Locator {
  return scope.getByRole("textbox", { name: label, exact: true });
}

/**
 * @description
 * Read the lines a field of code shows. A field shows no more than what is in view and a little around it, so that is a short text whole.
 *
 * @param scope - The page, or the part of it the field is in
 * @param label - What the field is called, the one Pawn code is typed in unless given
 * @returns A promise that settles with the lines, with a line feed between them
 */
export async function readCode(scope: Page | Locator, label: string = "Pawn code"): Promise<string> {
  return (await codeField(scope, label).locator(".cm-line").allTextContents()).join("\n");
}

/**
 * @description
 * What the field of the text of the document is called
 */
export const TEXT_FIELD = "Text of the document";

/**
 * @description
 * Open the panel that shows the document as text, with its shortcut
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with its field, once it shows the document
 */
export async function openText(page: Page): Promise<Locator> {
  await page.keyboard.press("ControlOrMeta+j");

  const field = codeField(page, TEXT_FIELD);

  // It opens where its caret is, and holds only what is near that of a long text.
  await expect(field).toContainText(/\S/);

  return field;
}

/**
 * @description
 * Read the text of the document as the editor has it, whole
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with the text
 */
export async function readText(page: Page): Promise<string> {
  return page.evaluate<string>("(() => { const { draft, said } = window.__SATD__.sheet.getState(); return draft?.source ?? said?.reading.source ?? ''; })()");
}

/**
 * @description
 * What the field of the exported code is called
 */
export const SCRIPT_FIELD = "Exported code";

/**
 * @description
 * Show the Pawn code beside the canvas, with its shortcut
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with its field, once it shows
 */
export async function openPawn(page: Page): Promise<Locator> {
  await page.keyboard.press("ControlOrMeta+.");

  const field = codeField(page, SCRIPT_FIELD);

  await expect(field).toBeVisible();

  return field;
}

/**
 * @description
 * Read the Pawn code that shows as it was written last, whole
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with the code, which is empty while it shows nowhere
 */
export async function readPawn(page: Page): Promise<string> {
  return page.evaluate<string>("window.__SATD__.script.getState().script?.code ?? ''");
}
