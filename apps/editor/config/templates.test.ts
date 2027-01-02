import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

import { TEMPLATES } from "@satd/template";
import { describe, expect, it } from "vitest";

import { SCENES } from "../src/core/consts/scene.const.ts";
import { TEMPLATE_COLORS, TEMPLATE_WORDS } from "../src/core/consts/template.const.ts";
import { getTemplatePicture } from "../src/core/start/picture.helper.ts";



/**
 * @description
 * The folder of the pictures. It is gone once they were taken out.
 */
const FOLDER = join(import.meta.dirname, "../public/templates");

describe("the templates the editor comes with", () => {
  it("should each have a name, something said of it, and colors with names", () => {
    expect(Object.keys(TEMPLATE_WORDS)).toEqual(TEMPLATES.map(({ id }) => id));
    expect(TEMPLATES.flatMap(({ colors }) => colors).filter(color => !TEMPLATE_COLORS.has(color))).toEqual([]);
  });

  it("should each lie over a picture of San Andreas the editor has", () => {
    expect(TEMPLATES.filter(({ scene }) => SCENES.length > 0 && SCENES.every(({ name }) => name !== scene)).map(({ id }) => id)).toEqual([]);
  });

  it("should have a picture of each in each of its colors, and no other, where there are any", async () => {
    const files = (await readdir(FOLDER).catch(() => [])).filter(file => file.endsWith(".webp"));
    const wanted = TEMPLATES.flatMap(template => template.colors.map(color => getTemplatePicture(template, color).replace("./templates/", "")));

    expect(files.length === 0 ? [] : files.toSorted()).toEqual(files.length === 0 ? [] : wanted.toSorted());
    expect(Math.max(0, ...await Promise.all(files.map(async file => (await stat(join(FOLDER, file))).size)))).toBeLessThan(25_000);
  });

  it("should say beside the pictures on which terms they are there", async () => {
    const page = await readFile(join(FOLDER, "README.md"), "utf8").catch(() => null);

    expect(page === null || (page.includes("**not** covered by the MIT license") && page.includes("Rockstar Games"))).toBe(true);
  });
});
