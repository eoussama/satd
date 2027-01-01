import type { Page } from "@playwright/test";



/*
 * What the end-to-end tests do with palettes and read of them.
 */

/**
 * @description
 * Have the browser keep a palette with a gold and an ink, unless it has one already
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once it does
 */
export async function keepShop(page: Page): Promise<void> {
  await page.evaluate(`(() => {
    const { palette } = window.__SATD__;

    if (palette.getState().palettes.length === 0) {
      palette.getState().put("shop", { id: "shop", name: "Los Santos", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }, { id: "ink", name: "ink", color: 0x10141FFF }] });
    }
  })()`);
}

/**
 * @description
 * Have the browser keep that palette, and every TextDraw of the document follow the gold with the color of its text
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once they do
 */
export async function followGold(page: Page): Promise<void> {
  await keepShop(page);
  await page.evaluate(`(() => {
    const { document } = window.__SATD__;

    document.getState().change("Change color", design => ({ ...design, textdraws: design.textdraws.map(textdraw => ({ ...textdraw, named: { color: { palette: "shop", color: "gold" } } })) }));
  })()`);
}

/**
 * @description
 * Give the gold of the palette another color, as one step of the project that is on
 *
 * @param page - The page the editor is on
 * @param color - The color
 * @returns A promise that settles once it has it
 */
export async function changeGold(page: Page, color: number): Promise<void> {
  await page.evaluate(`window.__SATD__.changePalette("shop", palette => ({ ...palette, colors: palette.colors.map(entry => entry.id === "gold" ? { ...entry, color: ${color} } : entry) }))`);
}

/**
 * @description
 * Read the color of the text of each TextDraw of the document, and what it follows
 *
 * @param page - The page the editor is on
 * @returns Each as a text, such as "f2c14eff gold", or the number alone for one that is free
 */
export async function readColors(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>("window.__SATD__.document.getState().history.present.state.textdraws.map(({ color, named }) => [color.toString(16).padStart(8, '0'), named?.color?.color].filter(Boolean).join(' '))");
}

/**
 * @description
 * Read the palettes the browser keeps
 *
 * @param page - The page the editor is on
 * @returns Each as a text, such as "Los Santos: gold f2c14eff, ink 10141fff"
 */
export async function readPalettes(page: Page): Promise<Array<string>> {
  return page.evaluate<Array<string>>(`(JSON.parse(localStorage.getItem("satd.palettes"))?.palettes ?? []).map(({ colors, name }) => name + ": " + colors.map(color => color.name + " " + color.color.toString(16).padStart(8, "0")).join(", "))`);
}
