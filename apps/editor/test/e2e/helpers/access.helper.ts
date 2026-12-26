import type { Page } from "@playwright/test";

import { AxeBuilder } from "@axe-core/playwright";
import { expect } from "@playwright/test";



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
 * Find what is wrong with the page as it is now
 *
 * @param page - The page the editor is on
 * @returns What is wrong, nothing when all is well
 */
export async function findFaults(page: Page): Promise<Array<IFault>> {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).disableRules(LEFT_OUT).analyze();

  return violations.map(({ id, nodes }) => ({ rule: id, elements: nodes.map(({ failureSummary, target }) => `${target.join(" ")}: ${failureSummary ?? ""}`) }));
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
   * Whether its middle is in the window, with nothing else over it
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
    const top = document.elementsFromPoint(x + width / 2, y + height / 2).find(under => !isTooltip(under)) ?? null;
    const hasFrame = (target, pseudo) => {
      const { outlineStyle, outlineWidth, borderTopWidth, borderTopColor, backgroundColor, content } = getComputedStyle(target, pseudo);

      return (outlineStyle !== "none" && Number.parseFloat(outlineWidth) >= 2)
        || (pseudo !== undefined && content !== "none" && (Number.parseFloat(borderTopWidth) >= 2 || backgroundColor !== "rgba(0, 0, 0, 0)"));
    };
    const label = element.getAttribute("aria-label") ?? element.textContent.trim();

    return {
      name: (element.getAttribute("role") ?? element.tagName.toLowerCase()) + " " + label,
      isFramed: hasFrame(row) || hasFrame(row, "::after") || [element.parentElement, element.closest(".cm-editor")].some(parent => parent !== null && hasFrame(parent)),
      isInView: top !== null && (row.contains(top) || top.contains(row)),
    };
  })()`);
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
