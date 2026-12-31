import type { Page } from "@playwright/test";
import type { IPiece } from "@satd/model";

import { expect } from "@playwright/test";
import { tool } from "./document.helper.ts";
import { prefabPicker } from "./prefab.helper.ts";



/*
 * What the end-to-end tests do with what comes ready-made, and what they read of it.
 */

/**
 * @description
 * Pick something of the picker by its name with the keys, which has the tool put it from then on
 *
 * @param page - The page the editor is on
 * @param name - What it is called
 * @returns A promise that settles once the canvas has the keys
 */
export async function pick(page: Page, name: string): Promise<void> {
  await tool(page, "Prefab").click();
  await expect(page.getByRole("searchbox", { name: "Search prefabs" })).toBeFocused();
  await page.keyboard.type(name);
  await page.keyboard.press("Enter");
  await expect(prefabPicker(page)).toBeHidden();
  await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
}

/**
 * @description
 * Read what each group of the project that is on says that is ready-made
 *
 * @param page - The page the editor is on
 * @returns What each says, with its name
 */
export async function readPieces(page: Page): Promise<Array<IPiece & { readonly name: string }>> {
  return page.evaluate("window.__SATD__.document.getState().history.present.state.groups.flatMap(({ name, piece }) => piece === undefined ? [] : [{ ...piece, name }])");
}

/**
 * @description
 * Read the frame of something ready-made
 *
 * @param page - The page the editor is on
 * @param name - What its group is called
 * @returns Where it starts and how large it is, in whole canvas units
 */
export async function readFrame(page: Page, name: string): Promise<ReadonlyArray<number>> {
  const piece = (await readPieces(page)).find(other => other.name === name);

  return piece === undefined ? [] : [piece.place.x, piece.place.y, piece.size.x, piece.size.y].map(Math.round);
}
