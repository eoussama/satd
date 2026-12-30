import type { Locator, Page } from "@playwright/test";

import { expect } from "@playwright/test";

import { groupRow } from "./group.helper.ts";
import { tab } from "./project.helper.ts";



/*
 * What the end-to-end tests do with prefabs like a user, and what they read of them.
 */

/**
 * @description
 * Make a prefab of a group with the keys, and wait for the browser to have it
 *
 * @param page - The page the editor is on
 * @param name - What the group is called
 * @returns A promise that settles once the group is a copy of it
 */
export async function makePrefab(page: Page, name: string): Promise<void> {
  await groupRow(page, name).first().click();
  await page.keyboard.press("ControlOrMeta+Alt+k");
  await expect(groupRow(page, name).first().locator("[data-kind=prefab]")).toBeVisible();
}

/**
 * @description
 * Find the section of the properties for a copy of a prefab
 *
 * @param page - The page the editor is on
 * @returns The section
 */
export function prefabSection(page: Page): Locator {
  return page.locator("[data-slot=prefab-section]");
}

/**
 * @description
 * Open the prefab the copy that is selected is of from the properties, and wait for its tab to be on
 *
 * @param page - The page the editor is on
 * @param name - What the prefab is called
 * @returns A promise that settles once it shows
 */
export async function editOriginal(page: Page, name: string): Promise<void> {
  await prefabSection(page).getByRole("button", { name: "Edit the original" }).click();
  await expect(tab(page, name)).toHaveAttribute("aria-selected", "true");
}

/**
 * @description
 * Find what is said over the canvas of a project whose copies are behind
 *
 * @param page - The page the editor is on
 * @returns The notice
 */
export function prefabNotice(page: Page): Locator {
  return page.locator("[data-slot=prefab-notice]");
}

/**
 * @description
 * Find what picks a prefab beside the toolbox
 *
 * @param page - The page the editor is on
 * @returns The picker
 */
export function prefabPicker(page: Page): Locator {
  return page.locator("[data-slot=tool-picker]");
}

/**
 * @description
 * Read what is in the copies of prefabs of the project that is on
 *
 * @param page - The page the editor is on
 * @returns For each TextDraw that is a part of a copy its part, and its text
 */
export async function readParts(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>("window.__SATD__.document.getState().history.present.state.textdraws.filter(textdraw => textdraw.part !== undefined).map(({ part, text }) => part + ': ' + text)");
}

/**
 * @description
 * Give a TextDraw another text, as one step
 *
 * @param page - The page the editor is on
 * @param name - What the TextDraw is called
 * @param text - The text
 * @returns A promise that settles once it says that
 */
export async function sayText(page: Page, name: string, text: string): Promise<void> {
  await page.evaluate(`window.__SATD__.document.getState().change("Set text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === ${JSON.stringify(name)} ? { ...textdraw, text: ${JSON.stringify(text)} } : textdraw) }))`);
}
