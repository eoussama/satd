import type { Locator, Page } from "@playwright/test";

import process from "node:process";

import { expect } from "@playwright/test";



/*
 * What the end-to-end tests do to the settings, the projects and their files like a user.
 */

/**
 * @description
 * Write a shortcut the way the platform the tests run on writes one, since that is how the editor shows it
 *
 * @param other - The shortcut as Windows and Linux write it, such as "Ctrl+Z"
 * @param apple - The shortcut as Apple's platforms write it, such as "⌘Z"
 * @returns The one the editor shows here
 */
export function shortcut(other: string, apple: string): string {
  return process.platform === "darwin" ? apple : other;
}

/**
 * @description
 * Find what the status bar says of the saving
 *
 * @param page - The page the editor is on
 * @returns What says whether everything is saved
 */
export function saveStatus(page: Page): Locator {
  return page.locator("[data-slot=save-status]");
}

/**
 * @description
 * Wait for the browser to have kept the project as it is: what the status bar says once it has
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once everything is saved
 */
export async function waitUntilSaved(page: Page): Promise<void> {
  await expect(saveStatus(page)).toHaveText(/^Saved/);
}

/**
 * @description
 * Open the editor, and wait for it to show
 *
 * @param page - The page to open it on
 * @returns A promise that settles once the editor shows
 */
export async function openEditor(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
}

/**
 * @description
 * Have the browser be one without the File System Access API, as Firefox and Safari are:
 * a file is then opened through a file input and saved as a download, which a test can follow
 *
 * @param page - The page the editor is to open on
 * @returns A promise that settles once every page opened from now on is without the pickers
 */
export async function withoutFilePickers(page: Page): Promise<void> {
  await page.addInitScript(`
    Object.defineProperty(window, "showOpenFilePicker", { value: undefined, configurable: true });
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined, configurable: true });
  `);
}

/**
 * @description
 * Have the pickers of the browser give files of the private file system of the page. No test can answer the pickers themselves,
 * and those files have the browser's own handles: they are read, written, told apart and kept as those of any other file.
 * A picker gives the file that nameNextFile named, and the one that saves gives the file it proposes unless one was named.
 *
 * @param page - The page the editor is to open on
 * @returns A promise that settles once every page opened from now on has such pickers
 */
export async function withPrivateFiles(page: Page): Promise<void> {
  await page.addInitScript(`(() => {
    const find = async name => (await navigator.storage.getDirectory()).getFileHandle(name, { create: true });

    window.showSaveFilePicker = async ({ suggestedName }) => find(window.__next__ ?? suggestedName);
    window.showOpenFilePicker = async () => Promise.all([window.__next__].flat().map(find));
  })()`);
}

/**
 * @description
 * Name the file, or the files, the pickers of withPrivateFiles give from now on
 *
 * @param page - The page the editor is on
 * @param names - What the files are called
 * @returns A promise that settles once they are named
 */
export async function nameNextFile(page: Page, ...names: ReadonlyArray<string>): Promise<void> {
  await page.evaluate(`window.__next__ = ${JSON.stringify(names)}.length === 1 ? ${JSON.stringify(names[0])} : ${JSON.stringify(names)}`);
}

/**
 * @description
 * Read a file of withPrivateFiles
 *
 * @param page - The page the editor is on
 * @param name - What the file is called
 * @returns What it holds
 */
export async function readPrivateFile(page: Page, name: string): Promise<string> {
  return page.evaluate<string>(`navigator.storage.getDirectory().then(root => root.getFileHandle(${JSON.stringify(name)})).then(handle => handle.getFile()).then(file => file.text())`);
}

/**
 * @description
 * Write a file of withPrivateFiles from outside the editor, as another program does
 *
 * @param page - The page the editor is on
 * @param name - What the file is called
 * @param text - What it holds from now on
 * @returns A promise that settles once it is written
 */
export async function writePrivateFile(page: Page, name: string, text: string): Promise<void> {
  await page.evaluate(`(async () => {
    const file = await (await navigator.storage.getDirectory()).getFileHandle(${JSON.stringify(name)}, { create: true });
    const writable = await file.createWritable();

    await writable.write(${JSON.stringify(text)});
    await writable.close();
  })()`);
}

/**
 * @description
 * Open the settings dialog from the top bar, on one of its sections
 *
 * @param page - The page the editor is on
 * @param section - What the section is called, the one the dialog opens on unless given
 * @returns The dialog
 */
export async function openSettings(page: Page, section?: string): Promise<Locator> {
  const dialog = page.getByRole("dialog", { name: "Settings" });

  await page.getByRole("banner").getByRole("button", { name: "Settings" }).click();
  await expect(dialog).toBeVisible();

  if (section !== undefined) {
    await dialog.getByRole("tab", { name: section }).click();
    await expect(dialog.getByRole("heading", { name: section, level: 2 })).toBeVisible();
  }

  return dialog;
}

/**
 * @description
 * Close the settings dialog from the button at its corner, and wait for it to be gone
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the dialog is gone
 */
export async function closeSettings(page: Page): Promise<void> {
  const dialog = page.getByRole("dialog", { name: "Settings" });

  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toBeHidden();
}

/**
 * @description
 * Record a shortcut from one of the buttons of the list of shortcuts: click it, and press the keys
 *
 * @param page - The page the editor is on
 * @param name - What the button is called, such as "Add a shortcut to Undo"
 * @param keys - The keys to press, the way Playwright writes them
 * @returns A promise that settles once the keys are pressed
 */
export async function recordShortcut(page: Page, name: string, keys: string): Promise<void> {
  const button = page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name, exact: true });

  await button.click();
  await expect(button).toHaveText("Press a shortcut");
  await page.keyboard.press(keys);
}

/**
 * @description
 * Pick an item of the File menu, or of another menu of the top bar
 *
 * @param page - The page the editor is on
 * @param item - What the item is called, or what its name starts with
 * @param menu - What the menu is called
 * @returns A promise that settles once the item is clicked and the menu is gone
 */
export async function pickFromMenu(page: Page, item: RegExp | string, menu: "Edit" | "Export" | "File" | "View" = "File"): Promise<void> {
  await page.getByRole("banner").getByRole("button", { name: menu, exact: true }).click();
  await page.getByRole("menuitem", { name: item }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

/**
 * @description
 * Open another project the browser keeps, or go to it when it is open, from the submenu of the File menu
 *
 * @param page - The page the editor is on
 * @param name - What the project is called
 * @returns A promise that settles once the project shows under its name
 */
export async function openRecent(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: "Open recent" }).click();
  await page.getByRole("menuitem", { name: new RegExp(`^${name}\\s*\\d+ TextDraw`) }).click();
  await expect(onTab(page)).toHaveText(name);
}

/**
 * @description
 * Find the tab of an open project
 *
 * @param page - The page the editor is on
 * @param name - What the project is called
 * @returns The tab
 */
export function tab(page: Page, name: string): Locator {
  return page.locator("[data-tab]").filter({ has: page.getByText(name, { exact: true }) });
}

/**
 * @description
 * Find what the project that is on is called on its tab
 *
 * @param page - The page the editor is on
 * @returns The name, as the tab shows it
 */
export function onTab(page: Page): Locator {
  return page.locator("[data-tab][aria-selected=true] [data-slot=tab-name]");
}

/**
 * @description
 * Read which projects are open, in the order of their tabs
 *
 * @param page - The page the editor is on
 * @returns What each is called, the one that is on by the name its document has
 */
export async function readTabs(page: Page): Promise<Array<string>> {
  return page.evaluate(`(() => {
    const on = window.__SATD__.project.getState().id;
    const name = window.__SATD__.document.getState().history.present.state.name;

    return window.__SATD__.tabs.getState().tabs.map(tab => tab.id === on ? name : tab.name);
  })()`);
}

/**
 * @description
 * Rename the document from the File menu, on its tab
 *
 * @param page - The page the editor is on
 * @param name - What to call it
 * @returns A promise that settles once the document shows under its new name
 */
export async function renameDocument(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: "Rename project" }).click();
  await page.getByRole("textbox", { name: "Document name" }).fill(name);
  await page.keyboard.press("Enter");
  await expect(onTab(page)).toHaveText(name);
}

/**
 * @description
 * Find a toast by what it says. One that says something went wrong is also told to whoever does not see it,
 * in a part of the page of its own, which is not the toast.
 *
 * @param page - The page the editor is on
 * @param text - What the toast says, or part of it
 * @returns The toast
 */
export function toast(page: Page, text: RegExp | string): Locator {
  return page.locator("[data-slot=toast]").filter({ hasText: text });
}
