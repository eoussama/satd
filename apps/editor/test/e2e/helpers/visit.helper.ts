import type { Page } from "@playwright/test";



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
 * Have the editor have been in the browser before at whatever address a page is opened. The configuration of the tests says so for the one they are at.
 *
 * @param page - The page the editor is to open on
 * @returns A promise that settles once every page opened from now on is of a browser the editor was in
 */
export async function visitBefore(page: Page): Promise<void> {
  await page.addInitScript(({ name, value }) => localStorage.setItem(name, value), VISITED);
}
