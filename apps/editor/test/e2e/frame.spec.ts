import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { openText } from "./helpers/code.helper.ts";
import { addTextDraw, setTextDraws, tool } from "./helpers/document.helper.ts";
import { openEditor, renameDocument } from "./helpers/project.helper.ts";
import { beginProject } from "./helpers/start.helper.ts";



/**
 * @description
 * A rectangle of the window, as the page tells it
 */
interface IBox {

  /**
   * @description
   * What stands there
   */
  readonly name: string;

  /**
   * @description
   * How far its left edge is from that of the window, in pixels
   */
  readonly left: number;

  /**
   * @description
   * How far its right edge is
   */
  readonly right: number;
}

/**
 * @description
 * Read where the controls of a bar are, from the first to the last
 *
 * @param page - The page the editor is on
 * @param area - The bar, by its area
 * @returns Each control
 */
async function readBar(page: Page, area: string): Promise<Array<IBox>> {
  return page.evaluate<Array<IBox>>(`(() => {
    const bar = document.querySelector("[data-area=${area}]");
    const scroller = bar.querySelector("[data-slot=tab-scroller]");
    const controls = [...bar.querySelectorAll("a, button, input, h1")].filter(element => element.getBoundingClientRect().width > 1);

    return [...controls, ...scroller === null ? [] : [scroller]].map((element) => {
      const { left, right } = element.getBoundingClientRect();

      return { name: element.getAttribute("aria-label") ?? element.dataset.slot ?? element.textContent, left, right };
    }).sort((first, second) => first.left - second.left);
  })()`);
}

/**
 * @description
 * List what of a bar lies over what is before it, or outside of the window
 *
 * @param page - The page the editor is on
 * @param area - The bar
 * @returns What each is called
 */
async function findCrowded(page: Page, area: string): Promise<Array<string>> {
  const boxes = await readBar(page, area);
  const { width } = page.viewportSize()!;

  // The zoom and the button of its menu share an edge, a pixel wide.
  return boxes.filter(({ left, right }, index) => left < (index === 0 ? 0 : boxes[index - 1]!.right - 1.01) || right > width).map(({ name }) => name);
}

test.describe("the frame of the editor", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  for (const width of [1920, 1440, 1280, 1024, 800, 768, 720, 640]) {
    test(`has the search in the exact middle and nothing over anything else in a window ${width} pixels wide, whatever is open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await addTextDraw(page, "Box");
      await renameDocument(page, "The panels of every player");
      await beginProject(page);

      for (const isCode of [false, true]) {
        if (isCode) {
          await page.getByRole("button", { name: "Code", exact: true }).click();
        }

        const search = (await page.getByRole("button", { name: "Search or do anything" }).boundingBox())!;

        expect(search.x + search.width / 2).toBeCloseTo(width / 2, 0);
        expect(await findCrowded(page, "top-bar"), "the top bar").toEqual([]);
        expect(await findCrowded(page, "stage-bar"), "the bar over the stage").toEqual([]);
        // One tab at least is whole.
        expect((await page.locator("[data-slot=tab-scroller]").boundingBox())!.width).toBeGreaterThanOrEqual(80);
      }
    });
  }

  test("has every control of its bars and its toolbox on whole pixels, and the button that is filled as tall as the outlined one beside it", async ({ page }) => {
    // One between two pixels has its icon and its edges blurred on a screen that is not a sharp one.
    expect(await page.evaluate(`[...document.querySelectorAll("[data-area=top-bar] a, [data-area=top-bar] button, [data-area=stage-bar] button, [data-area=stage-bar] input")].filter(element => element.getBoundingClientRect().y % 1 !== 0).map(element => element.textContent)`)).toEqual([]);
    expect(await page.evaluate(`[...document.querySelectorAll("[data-tool]")].map(element => element.getBoundingClientRect()).filter(({ x, y }) => x % 1 !== 0 || y % 1 !== 0).length`)).toBe(0);
    await expect(page.getByRole("button", { name: "Export", exact: true })).toHaveCSS("background-clip", "border-box");
    await expect(tool(page, "Select")).toHaveCSS("background-clip", "border-box");
  });

  test("has the lines under its bars meet, and what is in the side panel on the same edges from the top to the bottom", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await addTextDraw(page, "Text");

    const lines = await page.evaluate<Array<number>>("[document.querySelector('[data-area=stage-bar]'), document.querySelector('[data-area=properties] h2').parentElement].map(bar => bar.getBoundingClientRect().bottom)");
    const edges = await page.evaluate<Array<Array<number>>>(`(() => {
      const properties = document.querySelector("[data-area=properties]");
      const layers = document.querySelector("[data-area=layers]");
      const read = elements => [...new Set(elements.map(read => read()))];
      const side = (element, name) => () => element.getBoundingClientRect()[name];
      const middle = element => () => element.getBoundingClientRect().x + element.getBoundingClientRect().width / 2;

      return [
        // Where the boxes start and end: the text, the first tab, the search.
        read([side(properties.querySelector("textarea"), "left"), side(layers.querySelector("[role=tab]"), "left"), side(layers.querySelector("input[type=search]"), "left")]),
        read([side(properties.querySelector("textarea"), "right"), side(layers.querySelector("input[type=search]"), "right")]),
        // The arrows of the two headers, and the eyes under them.
        read([middle(properties.querySelector("[data-command='view.toggle-properties']")), middle(layers.querySelector("[data-command='view.toggle-layers']")), middle(layers.querySelector("[data-row-action=hide]"))]),
        // What deletes, and the locks.
        read([middle(properties.querySelector("[data-command='edit.delete']")), middle(layers.querySelector("[data-row-action=lock]"))]),
      ];
    })()`);

    expect(new Set(lines).size, String(lines)).toBe(1);
    expect(edges.map(edge => edge.length), JSON.stringify(edges)).toEqual([1, 1, 1, 1]);

    // What is said where no layer is found starts there as well, under the search.
    const search = page.getByRole("searchbox", { name: "Find a layer" });

    await search.fill("nothing has this");
    expect((await page.getByRole("button", { name: "Show all", exact: true }).boundingBox())!.x).toBe((await search.boundingBox())!.x);
  });

  test("keeps the line under the search of the layers as the list scrolls under it", async ({ page }) => {
    await setTextDraws(page, Array.from({ length: 60 }, (_, index) => ({ name: `T${index}` })));

    const search = page.locator("[data-slot=layer-search]");
    const list = page.getByRole("tree", { name: "Layers" });
    const read = async (): Promise<number> => (await search.boundingBox())!.y + (await search.boundingBox())!.height;
    const line = await read();

    // One line parts the two: the head of the first scope has none of its own under it.
    await expect(search).toHaveCSS("border-bottom-width", "1px");
    await expect(page.locator("[data-scope]").first()).toHaveCSS("border-top-width", "0px");
    await expect(page.locator("[data-scope]").last()).toHaveCSS("border-top-width", "1px");

    await list.hover();
    await page.mouse.wheel(0, 400);

    await expect(page.locator("[data-scope]")).toHaveCount(0);
    expect(await read()).toBe(line);
  });

  test("has all of it at hand in a window zoomed to four times its size, where the top bar scrolls", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });

    expect(await findCrowded(page, "stage-bar")).toEqual([]);

    for (const name of ["Export", "Settings"]) {
      await page.getByRole("banner").getByRole("button", { name, exact: true }).focus();
      await expect(page.getByRole("banner").getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 1 });
    }

    await page.getByRole("button", { name: "Toggle side panel" }).click();
    await expect(page.getByRole("complementary")).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeInViewport({ ratio: 1 });
  });

  test("has a panel that is opened over the canvas in a narrow window lie over it, whatever had the focus", async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 450 });

    const properties = page.getByRole("complementary", { name: "Properties" });
    const canvas = page.getByRole("application", { name: "Canvas" });
    const isOver = async (): Promise<boolean> => properties.evaluate((panel) => {
      const { x, y } = panel.getBoundingClientRect();

      return panel.contains(panel.ownerDocument.elementFromPoint(x + 60, y + 60));
    });

    expect(await isOver()).toBe(true);

    // A click on what shows of the canvas leaves it where it is, and the keyboard brings the canvas it goes to before it.
    await canvas.click({ position: { x: 240, y: 200 } });
    expect(await isOver()).toBe(true);
    await page.keyboard.press("F6");
    await page.keyboard.press("Shift+F6");
    await expect(canvas).toBeFocused();
    expect(await isOver()).toBe(false);
  });

  test("opens the code between the canvas and the side panel, with the edge that resizes it at its left, and keeps its width", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openText(page);

    const code = page.getByRole("complementary", { name: "Text" });
    const [panel, stage, side] = await Promise.all([page.locator("[data-panel=sheet]"), page.getByRole("main"), page.locator("[data-panel=side]")].map(async part => (await part.boundingBox())!));

    expect(panel!.width).toBe(380);
    expect(stage!.x + stage!.width).toBe(panel!.x);
    expect(panel!.x + panel!.width).toBe(side!.x);

    const edge = (await page.getByRole("separator", { name: "Resize text panel" }).boundingBox())!;

    await page.mouse.move(edge.x + edge.width / 2, 400);
    await page.mouse.down();
    await page.mouse.move(edge.x + edge.width / 2 - 60, 400, { steps: 4 });
    await page.mouse.up();
    expect((await page.locator("[data-panel=sheet]").boundingBox())!.width).toBe(440);

    await code.getByRole("button", { name: "Toggle text panel" }).click();
    await expect(code).toHaveCount(0);
    await page.reload();
    await page.getByRole("button", { name: "Code", exact: true }).click();
    expect((await page.locator("[data-panel=sheet]").boundingBox())!.width).toBe(440);
  });

  test("keeps the menu that a slow right click opens, on a tab, on the canvas and in the list of layers", async ({ page }) => {
    await addTextDraw(page, "Box");

    for (const place of [page.locator("[data-tab]"), page.getByRole("application", { name: "Canvas" }), page.getByRole("tree", { name: "Layers" }).getByRole("treeitem")]) {
      await place.first().click({ button: "right", delay: 800 });
      await expect(page.getByRole("menuitem", { name: /^Duplicate/ })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toHaveCount(0);
    }
  });

  test("has what is typed take the place of all a field holds once it is clicked", async ({ page }) => {
    for (const [field, typed, shown] of [[page.getByRole("textbox", { name: "Zoom" }), "150", "150%"], [page.getByRole("spinbutton", { name: "Width" }), "1280", "1280"]] as const) {
      await field.click();
      await page.keyboard.type(typed);
      await page.keyboard.press("Enter");
      await expect(field).toHaveValue(shown);
    }
  });

  test("has everything its menus had before", async ({ page }) => {
    const read = async (menu: string): Promise<Array<string>> => {
      await page.getByRole("banner").getByRole("button", { name: menu, exact: true }).click();
      await expect(page.getByRole("menu")).toBeVisible();

      const items = await page.getByRole("menu").locator("[role^=menuitem]").allTextContents();

      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toHaveCount(0);

      return items.map(item => item.replace(/(?<=[a-z…%])(Ctrl|Shift|Alt|Del|Esc|Enter|F\d).*$/, ""));
    };

    expect(await read("File")).toEqual(["New project", "Open file…", "Save file", "Save file as…", "Save as a template", "Import from Pawn…", "Open recent", "Reopen closed project", "Rename project", "Duplicate project", "Close project", "Delete project", "Support SATD"]);
    expect(await read("Edit")).toEqual(["Cut", "Copy", "Paste", "Duplicate", "Repeat in a grid…", "Delete", "Select all", "Deselect all", "Find a layer", "Edit content", "Rename", "Group", "Ungroup", "Make a prefab", "Order", "Align", "Mirror", "Make per-player", "Hide", "Lock"]);
    expect(await read("View")).toEqual(["Preview", "Game", "Outline", "Game files", "Grid", "Rulers", "Guides", "Snapping", "Grid size", "New horizontal guide…", "New vertical guide…", "Remove all guides", "Side panel", "Properties", "Layers", "Text", "Pawn code", "HUD", "Theme", "Command menu…"]);
    expect(await read("Export")).toEqual(["Copy as Pawn", "Export to Pawn…", "Copy link", "Copy link with a password…", "Export as a picture…", "Save as text…", "Copy guide for AI chats"]);
  });
});
