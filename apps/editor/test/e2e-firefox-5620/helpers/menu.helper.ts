import type { Locator, Page } from "@playwright/test";

import { expect } from "@playwright/test";



/*
 * What the end-to-end tests do in the command menu like a user.
 */

/**
 * @description
 * Find the field of the command menu, whatever level it is on
 *
 * @param page - The page the editor is on
 * @returns The field
 */
export function menuField(page: Page): Locator {
  return page.locator("[data-command-menu]").getByRole("combobox");
}

/**
 * @description
 * Find a row of the command menu by how what it says begins
 *
 * @param page - The page the editor is on
 * @param name - What it says, or how that begins
 * @returns The row
 */
export function menuRow(page: Page, name: RegExp | string): Locator {
  return page.locator("[data-command-menu]").getByRole("option", { name, exact: typeof name === "string" });
}

/**
 * @description
 * Find the row of the command menu that is on
 *
 * @param page - The page the editor is on
 * @returns The row
 */
export function activeRow(page: Page): Locator {
  return page.locator("[data-command-menu] [role=option][aria-selected=true]");
}

/**
 * @description
 * Open the command menu with its shortcut, and wait for what it holds
 *
 * @param page - The page the editor is on
 * @returns Its field
 */
export async function openMenu(page: Page): Promise<Locator> {
  await page.keyboard.press("ControlOrMeta+k");
  await expect(menuField(page)).toBeFocused();

  return menuField(page);
}

/**
 * @description
 * Do something from the command menu with the keyboard alone: open it, type, and press Enter on what comes first
 *
 * @param page - The page the editor is on
 * @param text - What to type
 * @param row - What the row that comes first says, or how that begins
 * @returns A promise that settles once it is done
 */
export async function command(page: Page, text: string, row: RegExp | string): Promise<void> {
  await openMenu(page);
  await page.keyboard.type(text);
  await expect(activeRow(page)).toHaveAccessibleName(row);
  await page.keyboard.press("Enter");
}
