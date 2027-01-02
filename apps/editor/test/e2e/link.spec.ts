import type { Browser, Locator, Page } from "@playwright/test";

import { expect, test } from "@playwright/test";
import { createLink, LINK_MAX_LENGTH } from "@satd/link";

import { expectAccessible } from "./helpers/access.helper.ts";
import { readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { command } from "./helpers/menu.helper.ts";
import { onTab, openEditor, pickFromMenu, readTabs, tab, toast, waitUntilSaved } from "./helpers/project.helper.ts";
import { startPage } from "./helpers/start.helper.ts";
import { NEVER_VISITED, visitBefore } from "./helpers/visit.helper.ts";



/**
 * @description
 * Read what is on the clipboard, which the browser lets a page do that was given leave
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with the text
 */
async function readClipboard(page: Page): Promise<string> {
  return page.evaluate<string>("navigator.clipboard.readText()");
}

/**
 * @description
 * Wait until the editor is there, whatever dialog is over it
 *
 * @param page - The page it is on
 * @returns A promise that settles once the tests can read what it holds
 */
async function waitForStores(page: Page): Promise<void> {
  await page.waitForFunction("window.__SATD__ !== undefined && document.querySelector('[data-tab]') !== null");
}

/**
 * @description
 * Open a link in a browser of somebody else, which was in the editor before
 *
 * @param browser - The browser the tests are in
 * @param link - The link
 * @returns A promise that settles with the page it opened
 */
async function openElsewhere(browser: Browser, link: string): Promise<Page> {
  const page = await (await browser.newContext({ storageState: NEVER_VISITED })).newPage();

  await visitBefore(page);
  await page.goto(link);
  await waitForStores(page);

  return page;
}

/**
 * @description
 * Find the field of the password in a dialog
 *
 * @param page - The page the editor is on
 * @param title - What the dialog is called
 * @returns The field
 */
function password(page: Page, title: string): Locator {
  return page.getByRole("dialog", { name: title }).getByRole("textbox", { name: "Password" });
}

/**
 * @description
 * Write a screen of which a link gets as long as is asked for, with texts nothing makes shorter
 *
 * @param address - Where the editor is
 * @param length - How long the link is to be at most, in characters
 * @returns The link
 */
function createLong(address: string, length: number): string {
  let seed = 1;
  let text = "@name \"Long\";\n";
  let link = "";

  for (let index = 0; ; index++) {
    const letters = Array.from({ length: 200 }, () => {
      seed = seed * 48_271 % 2_147_483_647;

      return (seed % 36).toString(36);
    }).join("");

    text += `t${index} { text: "${letters}"; }\n`;

    const next = createLink(address, text);

    if (next.length > length) {
      return link;
    }

    link = next;
  }
}

test.describe("a screen as a link", () => {
  test.beforeEach(async ({ context, page }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openEditor(page);
    await setTextDraws(page, [{ name: "hello", text: "Hello", position: { x: 320, y: 120 } }, { name: "money", text: "$500", position: { x: 320, y: 160 } }]);
  });

  test("goes to somebody else, and opens there as a project of their own", async ({ baseURL, browser, page }) => {
    await pickFromMenu(page, /^Copy link$/, "Export");
    await expect(toast(page, "Copied the link. Whoever opens it gets this screen as a project of their own.")).toBeVisible();

    const link = await readClipboard(page);

    expect(link.startsWith(`${baseURL}/#screen=1`)).toBe(true);

    const other = await openElsewhere(browser, link);

    await expect.poll(async () => (await readTextDraws(other)).map(({ name, text }) => `${name} ${text}`)).toEqual(["hello Hello", "money $500"]);
    expect(other.url()).toBe(`${baseURL}/`);
    await expect(other.getByRole("dialog")).toHaveCount(0);

    // It is kept there, and a reload goes on with it and makes no other.
    await waitUntilSaved(other);

    const tabs = await readTabs(other);

    await other.reload();
    await waitForStores(other);
    await expect.poll(async () => readTabs(other)).toEqual(tabs);
    await expect.poll(async () => (await readTextDraws(other)).length).toBe(2);
    await other.context().close();
  });

  test("opens beside what is open, and goes back to the tab it made when it is opened again", async ({ baseURL, page }) => {
    const link = createLink(`${baseURL}/`, "@name \"Bank\";\n\n@palette Main {\n  $accent: #3D8BFFFF;\n}\n\n@group buy {\n  piece: button 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n  piece-settings: \"text\" \"Buy\" \"color\" $accent;\n}\n");
    const before = await readTabs(page);

    // The address of a page that is open changes, and nothing is loaded.
    await page.evaluate(`location.href = ${JSON.stringify(link)}`);
    await expect(onTab(page)).toHaveText(/Bank/);
    expect(await readTabs(page)).toEqual([...before, "Bank"]);
    expect((await readTextDraws(page)).map(({ name }) => name)).toContain("buy_label");

    await tab(page, before[0]!).click();
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(2);
    await page.evaluate(`location.href = ${JSON.stringify(link)}`);
    await expect(onTab(page)).toHaveText(/Bank/);
    expect(await readTabs(page)).toEqual([...before, "Bank"]);
  });

  test("is locked with a password, and opens with that only", async ({ browser, page }) => {
    await command(page, "link password", /^Copy link with a password/);

    const field = password(page, "Copy link with a password");

    await expect(field).toBeFocused();
    await expectAccessible(page, "the dialog that locks a link");
    await page.keyboard.type("it’s  ours");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(toast(page, /^Copied the link/)).toBeVisible();

    const other = await openElsewhere(browser, await readClipboard(page));
    const asked = password(other, "This screen is locked");

    await expect(asked).toBeFocused();
    await expectAccessible(other, "the dialog that opens a locked link");
    await other.keyboard.type("it's ours");
    await other.keyboard.press("Enter");
    await expect(other.getByRole("alert")).toHaveText("That is not the password");
    await expect(asked).toBeFocused();

    await asked.fill("it’s  ours");
    await expect(other.getByRole("alert")).toHaveCount(0);
    await other.getByRole("button", { name: "Show the password" }).click();
    await expect(asked).toHaveValue("it’s  ours");
    await other.getByRole("button", { name: "Open", exact: true }).click();
    await expect(other.getByRole("dialog")).toHaveCount(0);
    await expect.poll(async () => (await readTextDraws(other)).length).toBe(2);
    await other.context().close();
  });

  test("says what is wrong with one that was cut off, and leaves everything as it is", async ({ baseURL, page }) => {
    const before = await readTabs(page);

    const link = createLink(`${baseURL}/`, "a { text: \"Hello there\"; }").slice(0, -6);

    await page.evaluate(`location.href = ${JSON.stringify(link)}`);
    await expect(toast(page, /^The link was not opened\. A part of it is missing/)).toBeVisible();
    expect(await readTabs(page)).toEqual(before);
    expect(page.url()).toBe(`${baseURL}/`);
    expect((await readTextDraws(page)).length).toBe(2);
  });

  test("opens though it is as long as one can be", async ({ baseURL, browser }) => {
    const link = createLong(`${baseURL}/`, LINK_MAX_LENGTH);

    expect(link.length).toBeGreaterThan(LINK_MAX_LENGTH - 300);

    const other = await openElsewhere(browser, link);

    await expect.poll(async () => (await readTextDraws(other)).length).toBeGreaterThan(100);
    await other.context().close();
  });

  test("has nothing to copy of an empty screen", async ({ page }) => {
    await setTextDraws(page, []);
    await page.getByRole("button", { name: "Export" }).click();
    await expect(page.getByRole("menuitem", { name: "Copy link", exact: true })).toBeDisabled();
    await expect(page.getByRole("menuitem", { name: /^Copy link with a password/ })).toBeDisabled();
  });
});

test.describe("a link as the first thing anybody does", () => {
  test.use({ storageState: NEVER_VISITED });

  test("shows its screen at once, and asks how the editor is to start another time", async ({ baseURL, page }) => {
    await page.goto(createLink(`${baseURL}/`, "@name \"Bank\";\n\na {\n  text: \"Hello\";\n}\n"));
    await expect(onTab(page)).toHaveText(/Bank/);
    await expect(startPage(page)).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await readTabs(page)).toEqual(["Bank"]);
    await waitUntilSaved(page);

    await page.reload();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect.poll(async () => readTabs(page)).toEqual(["Bank"]);
  });
});
