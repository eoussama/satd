import type { Locator, Page } from "@playwright/test";
import type { TPieceValue } from "@satd/model";

import { expect } from "@playwright/test";
import { createTextDraw } from "@satd/model";
import { layer } from "./document.helper.ts";
import { pick } from "./piece.helper.ts";
import { editOriginal, makePrefab, prefabSection } from "./prefab.helper.ts";



/*
 * What the end-to-end tests do with the settings of prefabs like a user, and what they read of them.
 */

/**
 * @description
 * Put a card with a name and a price on the canvas, in a group called Card
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the document has it
 */
export async function setCard(page: Page): Promise<void> {
  const textdraws = [
    createTextDraw({ id: "Title", name: "Title", text: "Pistol", group: "Card", position: { x: 60, y: 100 }, textSize: { x: 160, y: 20 } }),
    createTextDraw({ id: "Price", name: "Price", text: "$1,200", group: "Card", position: { x: 60, y: 130 }, textSize: { x: 160, y: 20 }, color: 0xF2C14EFF }),
  ];

  await page.evaluate(`window.__SATD__.document.getState().change("Fill", document => ({ ...document, groups: [{ id: "Card", name: "Card", group: null }], textdraws: ${JSON.stringify(textdraws)} }))`);
}

/**
 * @description
 * Find the button that lets each copy have its own of something in the properties
 *
 * @param page - The page the editor is on
 * @param name - What the button says it is for: what the field is called, or the setting where there is one
 * @returns The button
 */
export function settingButton(page: Page, name: string): Locator {
  return page.locator("[data-slot=setting-button]").and(page.getByRole("button", { name: new RegExp(`^(?:Let each copy have|Each copy can have) its own .*: ${name}$`) }));
}

/**
 * @description
 * Make a setting of something of what is selected, with the button beside it
 *
 * @param page - The page the editor is on
 * @param field - What the field is called
 * @param name - What the setting is called
 * @returns A promise that settles once there is one
 */
export async function addSetting(page: Page, field: string, name: string): Promise<void> {
  await settingButton(page, field).click();
  await expect(page.getByRole("textbox", { name: "Name of the new setting" })).toBeFocused();
  await page.keyboard.type(name);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(settingButton(page, name)).toBeFocused();
}

/**
 * @description
 * Make a prefab of a card, open it, and give it the settings Name, Accent and Stock: its text, one color for its price and a bar, and how full that bar is.
 * The tab of the prefab is on after that, with nothing selected.
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once it has them
 */
export async function makeCard(page: Page): Promise<void> {
  await setCard(page);
  await makePrefab(page, "Card");
  await editOriginal(page, "Card");
  await layer(page, "Title").click();
  await addSetting(page, "Text", "Name");
  await layer(page, "Price").click();
  await addSetting(page, "Color", "Accent");

  await page.getByRole("application", { name: "Canvas" }).focus();
  await pick(page, "progress bar");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Progress bar" })).toBeVisible();
  await settingButton(page, "Color").click();
  await page.getByRole("group", { name: "Or use an existing one" }).getByRole("button", { name: "Accent" }).click();
  await addSetting(page, "Full", "Stock");
  await selectNothing(page);
}

/**
 * @description
 * Select nothing with the keys on the tab of a prefab. The first Escape can be for a tooltip that is still there.
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the settings of the prefab show
 */
export async function selectNothing(page: Page): Promise<void> {
  await page.getByRole("application", { name: "Canvas" }).focus();
  await expect(async () => {
    await page.keyboard.press("Escape");
    await expect(settingsSection(page)).toBeVisible({ timeout: 500 });
  }).toPass();
}

/**
 * @description
 * Find the section with the settings on the tab of a prefab
 *
 * @param page - The page the editor is on
 * @returns The section
 */
export function settingsSection(page: Page): Locator {
  return page.getByRole("region", { name: "Settings of this prefab" });
}

/**
 * @description
 * Find the field of a setting on the copies that are selected
 *
 * @param page - The page the editor is on
 * @param name - What the setting is called
 * @returns The field
 */
export function givenField(page: Page, name: string): Locator {
  return prefabSection(page).getByRole("group", { name: "Settings of the prefab" }).getByLabel(name, { exact: true });
}

/**
 * @description
 * Read what the copies of prefabs in the project that is on were given
 *
 * @param page - The page the editor is on
 * @returns What each was, by the ids of the settings, which is nothing for one that has all from its prefab
 */
export async function readGiven(page: Page): Promise<Array<Record<string, TPieceValue>>> {
  return page.evaluate("window.__SATD__.document.getState().history.present.state.groups.flatMap(({ copy }) => copy === undefined ? [] : [copy.values ?? {}])");
}

/**
 * @description
 * Read what the settings of the prefab that is on its tab are
 *
 * @param page - The page the editor is on
 * @returns The name and the value of each, in order
 */
export async function readSettings(page: Page): Promise<Array<readonly [name: string, value: TPieceValue]>> {
  return page.evaluate("(window.__SATD__.document.getState().history.present.state.settings ?? []).map(({ name, value }) => [name, value])");
}

/**
 * @description
 * Read a part of each copy of a prefab in the project that is on
 *
 * @param page - The page the editor is on
 * @param part - Which part, by the id it has in the prefab
 * @returns What each says, its color, and how wide it is in whole canvas units
 */
export async function readPart(page: Page, part: string): Promise<Array<readonly [text: string, color: number, width: number]>> {
  return page.evaluate(`window.__SATD__.document.getState().history.present.state.textdraws.filter(textdraw => textdraw.part === ${JSON.stringify(part)}).map(({ color, text, textSize }) => [text, color, Math.round(textSize.x)])`);
}
