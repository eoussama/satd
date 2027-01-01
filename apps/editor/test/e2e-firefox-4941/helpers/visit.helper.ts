import type { Locator, Page } from "@playwright/test";

import { expect } from "@playwright/test";



/*
 * What tells a browser the editor was in before from one it was never in: that it kept something of it. The editor asks how it is to start in the other,
 * so every test starts with this, by playwright.config.ts. One that is about the first use says that it starts with nothing.
 */

/**
 * @description
 * What a browser kept that the editor was in before
 */
export const VISITED = { name: "satd.setup", value: "true" };

/**
 * @description
 * What a test starts with that is about the first use: a browser that kept nothing
 */
export const NEVER_VISITED = { cookies: [], origins: [] };

/**
 * @description
 * Have the editor have been in the browser before at whatever address a page is opened, and whatever became of its storage since the test began.
 * The configuration of the tests says so for the one they are at.
 *
 * @param page - The page the editor is to open on
 * @returns A promise that settles once every page opened from now on is of a browser the editor was in
 */
export async function visitBefore(page: Page): Promise<void> {
  // The empty page a window begins with has no storage, and says so with an error.
  await page.addInitScript(`location.protocol.startsWith("http") && localStorage.setItem(${JSON.stringify(VISITED.name)}, ${JSON.stringify(VISITED.value)})`);
}

/**
 * @description
 * Find the setup, which asks how the editor is to start, whichever of its steps shows
 *
 * @param page - The page the editor is on
 * @returns Its dialog
 */
export function setupDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: /^(?:Set up SATD|Your game's screen|Your game's assets)$/ });
}

/**
 * @description
 * Open the editor in a browser it was never in, and wait for it to ask how it is to start
 *
 * @param page - The page to open it on, of a test that starts with NEVER_VISITED
 * @returns A promise that settles with the dialog that asks
 */
export async function visitFirst(page: Page): Promise<Locator> {
  await page.goto("/");
  await expect(setupDialog(page)).toBeVisible();

  return setupDialog(page);
}

/**
 * @description
 * Go to a step of the setup, with the steps on top of it
 *
 * @param page - The page the setup is on
 * @param name - What the step is called
 * @returns A promise that settles once it shows
 */
export async function goToStep(page: Page, name: "Assets" | "Editor" | "Game"): Promise<void> {
  const step = setupDialog(page).getByRole("list", { name: "Steps of the setup" }).getByRole("button", { name });

  await step.click();
  await expect(step).toHaveAttribute("aria-current", "step");
}
