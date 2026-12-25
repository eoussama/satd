import type { Locator, Page } from "@playwright/test";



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
