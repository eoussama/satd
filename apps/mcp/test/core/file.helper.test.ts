import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readTextFile, writeNewFile, writeScreenFile } from "../../src/core/file.helper.ts";



const makeFolder = async (): Promise<string> => mkdtemp(join(tmpdir(), "satd-test-"));

describe("writeScreenFile", () => {
  it("should write a screen with its folder, and over the screen that was there", async () => {
    const file = join(await makeFolder(), "screens/shop.tds");

    await expect(writeScreenFile(file, "a { text: \"x\"; }")).resolves.toBe(file);
    await writeScreenFile(file, "b { text: \"y\"; }\n");
    await expect(readFile(file, "utf8")).resolves.toBe("b { text: \"y\"; }\n");
  });

  it("should write over nothing else, and into no other kind of file", async () => {
    const file = join(await makeFolder(), "notes.tds");

    await writeFile(file, "My notes of today.");
    await expect(writeScreenFile(file, "a { text: \"x\"; }")).rejects.toThrow("holds no screen, so it stays as it is");
    await expect(readFile(file, "utf8")).resolves.toBe("My notes of today.");
    await expect(writeScreenFile(join(await makeFolder(), "a.bashrc"), "x")).rejects.toThrow("is not a .tds file");
  });
});

describe("writeNewFile", () => {
  it("should leave a file that is there as it is, unless it is told otherwise", async () => {
    const file = join(await makeFolder(), "shop.inc");

    await writeNewFile(file, "first", [".inc"]);
    await expect(writeNewFile(file, "second", [".inc"])).rejects.toThrow("is there already, so it stays as it is. Name another file, or say `over: true`");
    await expect(readFile(file, "utf8")).resolves.toBe("first\n");
    await writeNewFile(file, "second", [".inc"], true);
    await expect(readFile(file, "utf8")).resolves.toBe("second\n");
  });
});

describe("readTextFile", () => {
  it("should say what is wrong where there is none", async () => {
    await expect(readTextFile("nowhere/none.tds", [".tds"])).rejects.toThrow(/^There is no file at .*none\.tds\.$/);
    await expect(readTextFile("notes.md", [".tds", ".txt"])).rejects.toThrow("notes.md is not a .tds or .txt file.");
  });
});
