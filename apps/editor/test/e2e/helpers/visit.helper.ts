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
 * What a browser kept of the window the editor was in before: an empty project was open in it, which shows again. With nothing kept of any the start page would show.
 */
export const EMPTY_TAB = [
  { name: "satd.tabs", value: JSON.stringify({ tabs: [{ id: "first", name: "Untitled", isAway: false, isBehind: false, isNew: true, isPinned: false }], closed: [] }) },
  { name: "satd.project", value: JSON.stringify("first") },
];

/**
 * @description
 * What a test starts with that is about the first use: a browser that kept nothing
 */
export const NEVER_VISITED = { cookies: [], origins: [] };

/**
 * @description
 * Have the editor have been in the browser before at whatever address a page is opened, and whatever became of its storage since the test began,
 * with an empty project open where nothing was kept of any, which is another one in every browser.
 * The configuration of the tests says so for the one they are at.
 *
 * @param page - The page the editor is to open on
 * @returns A promise that settles once every page opened from now on is of a browser the editor was in
 */
export async function visitBefore(page: Page): Promise<void> {
  // The empty page a window begins with has no storage, and says so with an error.
  await page.addInitScript(`if (location.protocol.startsWith("http")) {
    localStorage.setItem(${JSON.stringify(VISITED.name)}, ${JSON.stringify(VISITED.value)});

    if (localStorage.getItem("satd.tabs") === null) {
      const id = Math.random().toString(36).slice(2);

      ${EMPTY_TAB.map(({ name, value }) => `localStorage.setItem(${JSON.stringify(name)}, ${JSON.stringify(value)}.replace("first", id));`).join(" ")}
    }
  }`);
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
