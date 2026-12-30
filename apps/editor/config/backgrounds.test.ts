import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { SCENE_NAME_MAX, SCENES } from "../src/core/consts/scene.const.ts";



/**
 * @description
 * The folder of the pictures. It is gone once they were taken out, and the list is empty then.
 */
const FOLDER = join(import.meta.dirname, "../public/backgrounds");

/**
 * @description
 * List the pictures of a folder
 *
 * @param folder - The folder
 * @returns A promise that settles with their names, without what tells that they are pictures
 */
async function listPictures(folder: string): Promise<Array<string>> {
  const files = await readdir(folder).catch(() => []);

  return files.filter(file => file.endsWith(".webp")).map(file => file.slice(0, -".webp".length)).sort();
}

describe("the pictures of San Andreas the editor comes with", () => {
  const names = SCENES.map(scene => scene.name);

  it("should each have a name of its own that a project can keep", () => {
    expect(new Set(names).size).toBe(names.length);
    expect(names.every(name => /^[a-z-]+$/.test(name) && name.length <= SCENE_NAME_MAX)).toBe(true);
  });

  it("should be the ones in their folder, each with a small one to pick it by", async () => {
    expect(await listPictures(FOLDER)).toEqual(names.toSorted());
    expect(await listPictures(`${FOLDER}/small`)).toEqual(names.toSorted());
  });

  it("should each weigh no more than a visitor waits for, and the small ones next to nothing", async () => {
    const weigh = async (folder: string): Promise<Array<number>> => Promise.all(names.map(async name => (await stat(`${folder}/${name}.webp`)).size));

    expect(Math.max(0, ...await weigh(FOLDER))).toBeLessThan(400_000);
    expect(Math.max(0, ...await weigh(`${FOLDER}/small`))).toBeLessThan(8_000);
  });

  it("should each stand in the page of the folder, with who made it", async () => {
    const page = await readFile(`${FOLDER}/README.md`, "utf8").catch(() => "");

    expect(names.filter(name => !page.includes(`| \`${name}.webp\``))).toEqual([]);
  });
});
