import type { Locator, Page } from "@playwright/test";

import { AxeBuilder } from "@axe-core/playwright";
import { expect } from "@playwright/test";

import { readShown } from "./game.helper.ts";



/*
 * What the end-to-end tests check of a screen for whoever does not see it, does not use a mouse, or needs things larger:
 * axe reads the page as a screen reader would, and tells of what has no name, of a role that is not what a thing does, and of what cannot be read.
 */

/**
 * @description
 * The rules a screen is held to: WCAG 2.2 at level A and AA, and what axe holds to be good practice beside them
 */
const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

/**
 * @description
 * What is no fault here. A menu, a popover and a toast are rendered at the end of the page, over the parts of the editor and in none of them.
 */
const LEFT_OUT = ["region"];

/**
 * @description
 * Something that is wrong with a screen, as a test that fails shows it
 */
export interface IFault {

  /**
   * @description
   * The rule that is broken
   */
  readonly rule: string;

  /**
   * @description
   * Each element that breaks it, by its selector, with why
   */
  readonly elements: ReadonlyArray<string>;
}

/**
 * @description
 * Check if something is cut by the edge of what it scrolls in, such as a field at the end of the properties. It is as large as it is once it is scrolled to.
 *
 * @param page - The page the editor is on
 * @param selector - What finds it
 * @returns True if a part of it is out of view, false otherwise
 */
async function isCut(page: Page, selector: string): Promise<boolean> {
  return page.evaluate<boolean>(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    const { top, bottom } = element.getBoundingClientRect();
    let outer = element.parentElement;

    while (outer !== null && !/auto|scroll/.test(getComputedStyle(outer).overflowY)) {
      outer = outer.parentElement;
    }

    return outer !== null && (top < outer.getBoundingClientRect().top || bottom > outer.getBoundingClientRect().bottom);
  })()`);
}

/**
 * @description
 * Find what is wrong with the page as it is now. What a menu or a dialog lies over, and keeps from being used, is left out: a part of a button is seen there.
 * So is how large something is that is cut by the edge of what it scrolls in.
 *
 * @param page - The page the editor is on
 * @returns What is wrong, nothing when all is well
 */
export async function findFaults(page: Page): Promise<Array<IFault>> {
  const { violations } = await new AxeBuilder({ page }).exclude("[data-base-ui-inert]").withTags(RULES).disableRules(LEFT_OUT).analyze();

  const faults: Array<IFault> = [];

  for (const { id, nodes } of violations) {
    const elements: Array<string> = [];

    for (const { failureSummary, target } of nodes) {
      const selector = target.join(" ");

      if (id !== "target-size" || !await isCut(page, selector)) {
        elements.push(`${selector}: ${failureSummary ?? ""}`);
      }
    }

    faults.push(...elements.length > 0 ? [{ rule: id, elements }] : []);
  }

  return faults;
}

/**
 * @description
 * List what is pressed on a screen and does not say that the Tab key stops at it. Safari goes past a button, a box and a link that do not,
 * and gives them no focus when they are clicked, unless the user turned that on in its settings.
 *
 * @param page - The page the editor is on, with the screen showing
 * @returns What each is, none when all of them say so
 */
async function findSkipped(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>(`[...document.querySelectorAll(":is(button, a[href], select, [type=checkbox], [type=radio], [type=range]):not([tabindex], :disabled)")]
    .filter(element => element.getClientRects().length > 0)
    .map(element => element.tagName.toLowerCase() + " " + (element.getAttribute("aria-label") ?? element.textContent.trim()))`);
}

/**
 * @description
 * Expect a screen to be one everybody can use, as far as a program can tell
 *
 * @param page - The page the editor is on, with the screen showing
 * @param screen - What the screen is called, for a test that fails to say which it is
 * @returns A promise that settles once it was checked
 */
export async function expectAccessible(page: Page, screen: string): Promise<void> {
  expect.soft(await findFaults(page), screen).toEqual([]);
  expect.soft(await findSkipped(page), `${screen}, with the Tab key in Safari`).toEqual([]);
}

/**
 * @description
 * What has the focus, as a test reads it
 */
export interface IStop {

  /**
   * @description
   * Its role and what it is called, such as "button Undo"
   */
  readonly name: string;

  /**
   * @description
   * Whether something shows that it has the focus: a frame around it, around the row it is on, or around what it is a part of
   */
  readonly isFramed: boolean;

  /**
   * @description
   * Whether its middle is in the window, with nothing else over it, and what it scrolls with cuts nothing of the frame around it
   */
  readonly isInView: boolean;
}

/**
 * @description
 * Read what has the focus
 *
 * @param page - The page the editor is on
 * @returns What it is, or null while the page itself has it
 */
export async function readStop(page: Page): Promise<IStop | null> {
  return page.evaluate<IStop | null>(`(() => {
    const element = document.activeElement;

    if (element === null || element === document.body) {
      return null;
    }

    const row = document.getElementById(element.getAttribute("aria-activedescendant") ?? "") ?? element;
    const { x, y, width, height } = row.getBoundingClientRect();
    // The tooltip of what had the focus before can still be on its way out, in what holds it at its place.
    const isTooltip = under => under.closest("[data-slot=tooltip-content]") !== null || under.querySelector(":scope > [data-slot=tooltip-content]") !== null;
    const hasFrame = (target, pseudo) => {
      const { outlineStyle, outlineWidth, borderTopWidth, borderTopColor, backgroundColor, content } = getComputedStyle(target, pseudo);

      return (outlineStyle !== "none" && Number.parseFloat(outlineWidth) >= 2)
        || (pseudo !== undefined && content !== "none" && (Number.parseFloat(borderTopWidth) >= 2 || backgroundColor !== "rgba(0, 0, 0, 0)"));
    };
    let scroller = element.parentElement;

    while (scroller !== null && (scroller.scrollHeight <= scroller.clientHeight || !/auto|scroll/.test(getComputedStyle(scroller).overflowY))) {
      scroller = scroller.parentElement;
    }

    const area = scroller?.getBoundingClientRect();
    // Of a list that is longer than what it scrolls in only a part shows, and is looked for in the middle of that.
    const [start, end] = area !== undefined && height > area.height ? [Math.max(y, area.top), Math.min(y + height, area.bottom)] : [y, y + height];
    const top = document.elementsFromPoint(x + width / 2, (start + end) / 2).find(under => !isTooltip(under)) ?? null;
    const frame = Number.parseFloat(getComputedStyle(row).outlineOffset) + 2;
    const isCut = area !== undefined && height < area.height && (y - frame < area.top - 0.5 || y + height + frame > area.bottom + 0.5);
    const label = element.getAttribute("aria-label") ?? element.textContent.trim();

    return {
      name: (element.getAttribute("role") ?? element.tagName.toLowerCase()) + " " + label,
      isFramed: hasFrame(row) || hasFrame(row, "::after") || [element.parentElement, element.closest(".cm-editor")].some(parent => parent !== null && (hasFrame(parent) || hasFrame(parent, "::after"))),
      isInView: top !== null && (row.contains(top) || top.contains(row)) && !isCut,
    };
  })()`);
}

/**
 * @description
 * Read what is drawn at the very edge of something, in the middle of each side, as the browser shows it.
 * That a frame is asked for does not say that it is seen: something in it can lie over it, and a contrast theme can draw it in a color of its own.
 *
 * @param element - What has the frame
 * @returns The red, green and blue at the top, the right, the bottom and the left, each as three numbers with commas between them
 */
export async function readEdges(element: Locator): Promise<Array<string>> {
  const { x, y, width, height } = (await element.boundingBox())!;
  const [left, top, right, bottom] = [Math.round(x), Math.round(y), Math.round(x + width) - 1, Math.round(y + height) - 1];
  const [middle, center] = [Math.round(x + width / 2), Math.round(y + height / 2)];
  const edges: Array<string> = [];

  for (const place of [{ x: middle, y: top }, { x: right, y: center }, { x: middle, y: bottom }, { x: left, y: center }]) {
    edges.push((await readShown(element.page(), { ...place, width: 1, height: 1 })).slice(0, 3).join(", "));
  }

  return edges;
}

/**
 * @description
 * Walk through a screen with the Tab key, from where the focus is until it comes back or leaves the page, and read every stop
 *
 * @param page - The page the editor is on
 * @param limit - How many stops there are at the most
 * @returns The stops, in the order they came in
 */
export async function walk(page: Page, limit: number = 120): Promise<Array<IStop>> {
  const stops: Array<IStop> = [];

  for (let press = 0; press < limit; press++) {
    await page.keyboard.press("Tab");

    const stop = await readStop(page);

    if (stop === null || (stops.length > 1 && stop.name === stops[0]?.name)) {
      break;
    }

    stops.push(stop);
  }

  return stops;
}
