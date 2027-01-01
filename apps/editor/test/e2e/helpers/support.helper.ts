import type { Locator, Page } from "@playwright/test";

import type { ITipRecord } from "../../../src/core/types/support.type.ts";

import { expect } from "@playwright/test";
import { NEW_TIP_RECORD, TIP_DAYS, TIP_USES } from "../../../src/core/consts/support.const.ts";
import { toDay } from "../../../src/core/support/due.helper.ts";
import { toast } from "./project.helper.ts";



/*
 * What the tests of the installed window and of the ways to leave a tip share.
 */

/**
 * @description
 * What the browser keeps the use of the editor under, and the version of its format
 */
const [USE_KEY, USE_VERSION] = ["satd.tip", 1];

/**
 * @description
 * Have the style sheet take the window for one of the app's own, or for one of the browser. No browser lets a test say so:
 * the developer tools of Chrome know of no such setting, and the others have none. So the question the style sheet asks is answered in it, which tells of no other window,
 * and needs no reload, as in a window that becomes the app's own while it is open.
 *
 * @param page - The page the editor is on
 * @param isInstalled - Whether it is the app's own
 * @returns A promise that settles with the questions the style sheet asks of the window, as they were written
 */
export async function setInstalled(page: Page, isInstalled: boolean): Promise<Array<string>> {
  return page.evaluate<Array<string>>(`(() => {
    const asked = [];
    const answer = (rules) => {
      for (const rule of rules) {
        rule.asked ??= rule.media?.mediaText.includes("display-mode") ? rule.media.mediaText : undefined;

        if (rule.asked !== undefined) {
          asked.push(rule.asked.replaceAll(/:\\s*/g, ": "));
          rule.media.mediaText = ${isInstalled} ? "all" : "not all";
        }

        answer(rule.cssRules ?? []);
      }
    };

    [...document.styleSheets].forEach(sheet => answer(sheet.cssRules));

    return [...new Set(asked)];
  })()`);
}

/**
 * @description
 * Have the browser know that the editor was of use: on enough days, and often enough, for somebody to be reminded of a tip after the next time
 *
 * @param page - The page the editor is on
 * @param record - What else it knows, nothing unless given
 * @returns A promise that settles once it does
 */
export async function haveUsed(page: Page, record: Partial<ITipRecord> = {}): Promise<void> {
  const now = await page.evaluate<number>("Date.now()");

  await page.evaluate(`localStorage.setItem(${JSON.stringify(USE_KEY)}, ${JSON.stringify(JSON.stringify({ version: USE_VERSION, ...NEW_TIP_RECORD, day: toDay(now), days: TIP_DAYS, uses: TIP_USES, ...record }))})`);
}

/**
 * @description
 * Read what the browser knows of the use of the editor
 *
 * @param page - The page the editor is on
 * @returns A promise that settles with it
 */
export async function readUse(page: Page): Promise<ITipRecord> {
  return page.evaluate<ITipRecord>(`JSON.parse(localStorage.getItem(${JSON.stringify(USE_KEY)}))`);
}

/**
 * @description
 * Find the toast that reminds somebody of a tip
 *
 * @param page - The page the editor is on
 * @returns The toast
 */
export function reminder(page: Page): Locator {
  return toast(page, "SATD is free. If it saves you time, you can leave a tip.");
}

/**
 * @description
 * Have the clock go on until somebody is reminded of a tip: what was done is told of first, for longer in one browser than in another, and nothing is pressed meanwhile
 *
 * @param page - The page the editor is on, whose clock a test has in hand
 * @returns A promise that settles once they are
 */
export async function waitForReminder(page: Page): Promise<void> {
  await expect(async () => {
    await page.clock.runFor(1000);
    await expect(reminder(page)).toBeVisible({ timeout: 50 });
  }).toPass({ intervals: [0], timeout: 20_000 });
}

/**
 * @description
 * Save the project as a file, which is downloaded, and see that it is said
 *
 * @param page - The page the editor is on, in a browser without file pickers
 * @returns A promise that settles once it is
 */
export async function download(page: Page): Promise<void> {
  await Promise.all([page.waitForEvent("download"), page.keyboard.press("ControlOrMeta+s")]);
  await expect(toast(page, /^Saved to/).last()).toBeVisible();
}
