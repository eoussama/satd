import type { Locator, Page } from "@playwright/test";
import type { ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import { expect } from "@playwright/test";
import { createTextDraw } from "@satd/model";
import { readScreen, toWindow, waitForStores } from "./stores.helper.ts";



/*
 * What the end-to-end tests do to the document like a user, and what they read of it from the stores afterward.
 */

/**
 * @description
 * What each kind of TextDraw is called in the menus
 */
export type TKindName = "Text" | "Box" | "Sprite" | "Model preview";

/**
 * @description
 * Find a tool of the toolbox
 *
 * @param page - The page the editor is on
 * @param name - What the tool is called there
 * @returns Its button
 */
export function tool(page: Page, name: "Box" | "Color picker" | "Hand" | "Model" | "Prefab" | "Select" | "Sprite" | "Text" | "Zoom"): Locator {
  return page.getByRole("toolbar", { name: "Tools" }).getByRole("button", { name, exact: true });
}

/**
 * @description
 * Take up the tool that draws a TextDraw of a kind from the toolbox, and wait for the canvas to have the keys:
 * the picker a sprite and a model preview open with it is closed without picking anything
 *
 * @param page - The page the editor is on
 * @param kind - What the kind is called
 * @returns A promise that settles once the tool is taken up and nothing is open
 */
export async function takeTool(page: Page, kind: TKindName): Promise<void> {
  await tool(page, kind === "Model preview" ? "Model" : kind).click();

  if (kind === "Sprite" || kind === "Model preview") {
    await expect(page.locator("[data-slot=tool-picker] input")).toBeFocused();
    await page.keyboard.press("Escape");
  }

  await expect(page.locator("[data-slot=tool-picker]")).toHaveCount(0);
  await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
}

/**
 * @description
 * Find the field behind the text that is typed right on the canvas, which nobody sees
 *
 * @param page - The page the editor is on
 * @returns The field, which is there for as long as one types
 */
export function canvasText(page: Page): Locator {
  return page.getByRole("application", { name: "Canvas" }).getByRole("textbox", { name: /^Text of / });
}

/**
 * @description
 * Put a TextDraw of the kind whose tool is taken up in the middle of what the camera shows with the Enter key,
 * and leave the field or the picker of what it shows that this goes on to
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the TextDraw is added and nothing is open
 */
export async function putInMiddle(page: Page): Promise<void> {
  const opened = page.getByRole("dialog");

  await page.keyboard.press("Enter");
  await expect(opened.or(canvasText(page).or(property(page, "Text")).or(property(page, "Picture, texture")).and(page.locator(":focus")))).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(opened).toHaveCount(0);
}

/**
 * @description
 * Add a TextDraw of a kind to the document from the toolbox, in the middle of what the camera shows
 *
 * @param page - The page the editor is on
 * @param kind - What the kind is called in the menu
 * @returns A promise that settles once the TextDraw is added and nothing is open
 */
export async function addTextDraw(page: Page, kind: TKindName = "Text"): Promise<void> {
  await takeTool(page, kind);
  await putInMiddle(page);
}

/**
 * @description
 * Give the document some TextDraws in place of the ones it has, on a target screen of 640 by 448, where a pixel is a canvas unit,
 * and look at the whole of it
 *
 * @param page - The page the editor is on
 * @param values - What each TextDraw has that a new one does not. Its name is its id too.
 * @returns A promise that settles once the document has them
 */
export async function setTextDraws(page: Page, values: ReadonlyArray<Partial<ITextDraw> & { readonly name: string }>): Promise<void> {
  const textdraws = values.map(value => createTextDraw({ id: value.name, ...value }));

  await waitForStores(page);
  await page.evaluate(`(() => {
    window.__SATD__.view.getState().setScreen({ width: 640, height: 448 });
    window.__SATD__.document.getState().change("Fill", document => ({ ...document, textdraws: ${JSON.stringify(textdraws)} }));
  })()`);
  await page.keyboard.press("Shift+1");
}

/**
 * @description
 * Read the TextDraws of the document
 *
 * @param page - The page the editor is on
 * @returns The TextDraws, in the order of the document
 */
export async function readTextDraws(page: Page): Promise<Array<ITextDraw>> {
  return page.evaluate<Array<ITextDraw>>("window.__SATD__.document.getState().history.present.state.textdraws");
}

/**
 * @description
 * Read the names of the selected TextDraws
 *
 * @param page - The page the editor is on
 * @returns The names, in the order the TextDraws were selected
 */
export async function readSelection(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>(`(() => {
    const { history, selection } = window.__SATD__.document.getState();

    return selection.map(id => history.present.state.textdraws.find(textdraw => textdraw.id === id).name);
  })()`);
}

/**
 * @description
 * Count the steps the history can undo
 *
 * @param page - The page the editor is on
 * @returns How many steps there are
 */
export async function readSteps(page: Page): Promise<number> {
  return page.evaluate<number>("window.__SATD__.document.getState().history.past.length");
}

/**
 * @description
 * Find the row of a TextDraw in the list of layers, which is called by its name and then by all else it shows
 *
 * @param page - The page the editor is on
 * @param name - The name of the TextDraw
 * @returns The row
 */
export function layer(page: Page, name: string): Locator {
  return page.getByRole("treeitem", { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ ,]`) });
}

/**
 * @description
 * Find one of the marks at the end of the row of a TextDraw, which a pointer can click
 *
 * @param page - The page the editor is on
 * @param name - The name of the TextDraw
 * @param action - What the mark does
 * @returns The mark
 */
export function layerAction(page: Page, name: string, action: "hide" | "issues" | "lock"): Locator {
  return layer(page, name).locator(`[data-row-action=${action}]`);
}

/**
 * @description
 * Find a field of the properties panel, for a text or for a number
 *
 * @param page - The page the editor is on
 * @param name - What the field is called
 * @returns The field
 */
export function property(page: Page, name: string): Locator {
  const panel = page.getByRole("complementary", { name: "Properties" });

  return panel.getByRole("textbox", { name, exact: true }).or(panel.getByRole("spinbutton", { name, exact: true }));
}

/**
 * @description
 * Find the label a number of the properties panel is scrubbed by
 *
 * @param page - The page the editor is on
 * @param name - What the field of the number is called
 * @returns The label
 */
export async function scrubHandle(page: Page, name: string): Promise<Locator> {
  const id = await property(page, name).getAttribute("id");

  return page.locator(`label[for="${id}"]`);
}

/**
 * @description
 * Find where a place of the game's canvas shows in the window, with the camera and the target screen as they are
 *
 * @param page - The page the editor is on
 * @param point - The place, in canvas units
 * @returns Its place in the window, in CSS pixels
 */
export async function canvasToWindow(page: Page, point: IPoint): Promise<IPoint> {
  const screen = await readScreen(page);

  return toWindow(page, { x: point.x * screen.width / 640, y: point.y * screen.height / 448 });
}
