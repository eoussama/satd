import type { Page } from "@playwright/test";

import { expect } from "@playwright/test";
import { closeSettings, openSettings } from "./project.helper.ts";



/*
 * What holds every button of the editor that shows an icon alone to its tooltip: one that says what it does, and the shortcut of its command
 * as the user has it now.
 */

/**
 * @description
 * What is pressed with the pointer: buttons and links, and the marks of a row and the cross of a tab, which are none to a screen reader
 */
const PRESSED = "button, a[href], [role=button], [data-row-action], [data-tab-close]";

/**
 * @description
 * A button that shows no word
 */
interface IIconButton {

  /**
   * @description
   * What it is called, or what kind of mark it is
   */
  readonly name: string;

  /**
   * @description
   * The id of the command it runs, or an empty text when it runs none
   */
  readonly command: string;

  /**
   * @description
   * What the browser says over it by itself, which is what the squares of the colors in the text have: the field of code draws them
   */
  readonly title: string;
}

/**
 * @description
 * What goes through the buttons of the editor as they come up
 */
export interface ITipCheck {

  /**
   * @description
   * Hold what shows now to its tooltips. What was seen already is passed over.
   *
   * @param screen - What shows, for a test that fails to say
   * @returns A promise that settles once each was pointed at
   */
  readonly look: (screen: string) => Promise<void>;

  /**
   * @description
   * List what was seen
   *
   * @returns The names of the buttons
   */
  readonly list: () => ReadonlyArray<string>;
}

/**
 * @description
 * Read the first shortcut of every command, as the settings show it
 *
 * @param page - The page the editor is on
 * @returns The shortcut of each, by the id of the command and by its title, without those that have none
 */
async function readShortcuts(page: Page): Promise<ReadonlyMap<string, string>> {
  await openSettings(page, "Shortcuts");

  const pairs = await page.evaluate<Array<[string, string]>>(`[...document.querySelectorAll("[role=dialog] li[data-command]")].flatMap((row) => {
    const [, label, title] = /^Change (.+), a shortcut of (.+)$/.exec(row.querySelector("button[aria-label^='Change ']")?.getAttribute("aria-label") ?? "") ?? [];

    return label === undefined ? [] : [[row.dataset.command, label], [title, label]];
  })`);

  await closeSettings(page);

  return new Map(pairs);
}

/**
 * @description
 * Find every button in view that shows no word, and mark each with its number for a test to point at. What a dialog lies over is not at hand,
 * and what the pointer goes through is there for the keyboard alone.
 *
 * @param page - The page the editor is on
 * @returns The buttons
 */
async function findIcons(page: Page): Promise<Array<IIconButton>> {
  return page.evaluate<Array<IIconButton>>(`(() => {
    const isSeen = (element) => {
      const { width, height } = element.getBoundingClientRect();
      const { pointerEvents, visibility } = getComputedStyle(element);

      return width > 1 && height > 1 && visibility === "visible" && pointerEvents !== "none" && element.closest("[inert], [data-base-ui-inert]") === null;
    };
    const hasWord = (element) => {
      const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);

      while (texts.nextNode()) {
        if (/[\\p{L}\\p{N}]/u.test(texts.currentNode.textContent) && isSeen(texts.currentNode.parentElement)) {
          return true;
        }
      }

      return false;
    };

    document.querySelectorAll("[data-probe]").forEach(element => element.removeAttribute("data-probe"));

    return [...document.querySelectorAll(${JSON.stringify(PRESSED)})].filter(element => isSeen(element) && !hasWord(element)).map((element, index) => {
      element.setAttribute("data-probe", String(index));

      return {
        name: element.getAttribute("aria-label") ?? element.dataset.rowAction ?? (element.hasAttribute("data-tab-close") ? "the cross of a tab" : element.textContent.trim()),
        command: element.dataset.command ?? "",
        title: element.closest(".cm-editor") === null ? "" : element.title,
      };
    });
  })()`);
}

/**
 * @description
 * Tell one button from another by what it does, and not by which of many alike it is: the settings have one of each for every command
 *
 * @param button - The button
 * @returns What tells it
 */
function toKind(button: IIconButton): string {
  return `${button.command} ${button.name.replace(/^(Remove|Change) .+ (?:from|a shortcut of) .+$/, "$1 a shortcut").replace(/^(Add a shortcut to|Reset the shortcuts of) .+$/, "$1 a command")}`;
}

/**
 * @description
 * Begin to hold the buttons of the editor to their tooltips
 *
 * @param page - The page the editor is on, with the shortcuts as the user has them
 * @returns What goes through them
 */
export async function checkTips(page: Page): Promise<ITipCheck> {
  const shortcuts = await readShortcuts(page);
  const seen = new Map<string, string>();
  const tip = page.locator("[data-slot=tooltip-content]");

  return {
    list: () => [...seen.values()],

    async look(screen: string): Promise<void> {
      for (const [index, button] of (await findIcons(page)).entries()) {
        const { command, name, title } = button;
        const label = `${name || "a button with no name"}, in ${screen}`;

        if (seen.has(toKind(button))) {
          continue;
        }

        seen.set(toKind(button), name);

        if (title !== "") {
          continue;
        }

        // The one before is gone first, which would pass for the tooltip of a button that has none. One that stays is of what has the focus.
        // That is left alone otherwise: some buttons, such as the dots that color words, are only there for as long as a field has it.
        await page.mouse.move(0, 0);

        if (await tip.first().waitFor({ state: "detached", timeout: 500 }).then(() => false, () => true)) {
          await page.evaluate("document.activeElement?.blur()");
        }

        await expect(tip).toHaveCount(0);
        await page.locator(`[data-probe="${index}"]`).hover();

        const isShown = await tip.first().waitFor({ timeout: 3000 }).then(() => true, () => false);
        const text = isShown ? await tip.first().textContent() ?? "" : "";

        expect.soft(text.trim(), `${label}: it shows no word and has no tooltip`).not.toBe("");
        // A button that has the name of a command and does not say that it runs it is held to the shortcut as well.
        expect.soft(text, `${label}: its tooltip leaves its shortcut out`).toContain(shortcuts.get(command) ?? shortcuts.get(name) ?? "");
      }

      await page.mouse.move(0, 0);
    },
  };
}
