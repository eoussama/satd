import type { Locator, Page } from "@playwright/test";

import { expect } from "@playwright/test";
import { pickFromMenu } from "./project.helper.ts";



/**
 * @description
 * Find the start page, which a tab shows that no project was begun on yet
 *
 * @param page - The page the editor is on
 * @returns The start page
 */
export function startPage(page: Page): Locator {
  return page.getByRole("main", { name: "Start" });
}

/**
 * @description
 * Begin an empty project on the start page, the way Enter does as it shows
 *
 * @param page - The page the editor is on, with the start page
 * @returns A promise that settles once the canvas shows
 */
export async function beginEmpty(page: Page): Promise<void> {
  await expect(startPage(page).getByRole("button", { name: /^Empty project/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
}

/**
 * @description
 * Begin an empty project on a tab of its own: from the menu, and over the start page that shows on it
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the canvas of the project shows
 */
export async function beginProject(page: Page): Promise<void> {
  await pickFromMenu(page, /^New project/);
  await beginEmpty(page);
}
