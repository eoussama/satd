import type { Locator, Page } from "@playwright/test";

import { createTextDraw, EFont, EScope } from "@satd/model";



/*
 * What the end-to-end tests of groups put on the canvas, and what they read of it.
 */

/**
 * @description
 * Something of a document of the tests: a TextDraw by its name, or a group by its name with what is in it.
 * The name is the id too. A TextDraw whose name starts with "p" is per-player.
 */
export type TNest = string | { readonly [group: string]: ReadonlyArray<TNest> };

/**
 * @description
 * Give the document sprites in groups, on a target screen of 640 by 448, where a pixel is a canvas unit, and look at the whole of it.
 * They stand in a row in the order they are listed: 40 units wide and high, the first at 20, 200, and each 60 units after the one before it.
 *
 * @param page - The page the editor is on
 * @param members - What stands in the document, in the drawing order
 * @returns A promise that settles once the document has them
 */
export async function setNest(page: Page, ...members: ReadonlyArray<TNest>): Promise<void> {
  const groups: Array<unknown> = [];
  const textdraws: Array<unknown> = [];

  /**
   * @description
   * List what stands somewhere
   *
   * @param inside - What stands there
   * @param group - The group it is in, or null for none
   */
  function add(inside: ReadonlyArray<TNest>, group: string | null): void {
    for (const member of inside) {
      if (typeof member === "string") {
        textdraws.push(createTextDraw({
          id: member,
          name: member,
          group,
          scope: member.startsWith("p") ? EScope.PLAYER : EScope.GLOBAL,
          font: EFont.SPRITE,
          text: "hud:radardisc",
          position: { x: 20 + textdraws.length * 60, y: 200 },
          textSize: { x: 40, y: 40 },
        }));

        continue;
      }

      for (const [name, inner] of Object.entries(member)) {
        groups.push({ id: name, name, group });
        add(inner, name);
      }
    }
  }

  add(members, null);
  await page.evaluate(`(() => {
    window.__SATD__.view.getState().setScreen({ width: 640, height: 448 });
    window.__SATD__.document.getState().change("Fill", document => ({ ...document, groups: ${JSON.stringify(groups)}, textdraws: ${JSON.stringify(textdraws)} }));
  })()`);
  await page.keyboard.press("Shift+1");
}

/**
 * @description
 * Read how the document is grouped
 *
 * @param page - The page the editor is on
 * @returns A line for each TextDraw in the order of the document: the names of the groups around it, the outermost first, and its own, such as "Card/Icon/Star"
 */
export async function readNest(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>(`(() => {
    const { groups, textdraws } = window.__SATD__.document.getState().history.present.state;

    return textdraws.map((textdraw) => {
      const names = [textdraw.name];

      for (let id = textdraw.group; id !== null;) {
        const group = groups.find(other => other.id === id);

        names.unshift(group.name);
        id = group.group;
      }

      return names.join("/");
    });
  })()`);
}

/**
 * @description
 * Read what is selected, a group as one
 *
 * @param page - The page the editor is on
 * @returns The names, each group in brackets and before the TextDraws that are in no group that is selected
 */
export async function readUnits(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>(`(() => {
    const { history, selectedGroups, selection } = window.__SATD__.document.getState();
    const { groups, textdraws } = history.present.state;
    const inside = new Set(selectedGroups);

    groups.forEach(group => inside.has(group.group) && inside.add(group.id));

    return [
      ...selectedGroups.map(id => "[" + groups.find(group => group.id === id).name + "]"),
      ...selection.map(id => textdraws.find(textdraw => textdraw.id === id)).filter(textdraw => !inside.has(textdraw.group)).map(textdraw => textdraw.name),
    ];
  })()`);
}

/**
 * @description
 * Find the rows of a group in the list of layers, one under each scope it stands in
 *
 * @param page - The page the editor is on
 * @param name - The name of the group
 * @returns The rows
 */
export function groupRow(page: Page, name: string): Locator {
  return page.getByRole("treeitem", { name: new RegExp(`^${name} \\d.*, (?:group|prefab)`) });
}

/**
 * @description
 * Read the rows of the list of layers
 *
 * @param page - The page the editor is on
 * @returns The name of each, with a dot before it for every group around it
 */
export async function readTree(page: Page): Promise<Array<string>> {
  return page.getByRole("treeitem").evaluateAll(rows => rows.map(row => `${".".repeat(Number(row.getAttribute("aria-level")) - 1)}${row.querySelector("[data-layer-name]")?.textContent ?? ""}`));
}
