import { mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readTextFile, writeTextFile } from "../../src/core/file.helper.ts";



const makeFolder = async (): Promise<string> => mkdtemp(join(tmpdir(), "satd-test-"));

describe("writeTextFile", () => {
  it("should make the folder there is none of, and write into no kind of file but those it is for", async () => {
    const file = join(await makeFolder(), "screens/shop.tds");

    await expect(writeTextFile(file, "a", [".tds"])).resolves.toBe(file);
    await expect(writeTextFile(join(await makeFolder(), ".bashrc"), "a", [".tds"])).rejects.toThrow("is not a .tds file");
  });

  it("should hold a link to the kind of what it leads to, whatever it is called itself", async () => {
    const folder = await makeFolder();

    await writeFile(join(folder, "gamemode.pwn"), "main() {}");
    await writeFile(join(folder, "shop.tds"), "a");
    await symlink(join(folder, "gamemode.pwn"), join(folder, "script.tds"));
    await symlink(join(folder, "none.sh"), join(folder, "nothing.tds"));
    await symlink(join(folder, "shop.tds"), join(folder, "other.tds"));

    for (const name of ["script.tds", "nothing.tds"]) {
      await expect(writeTextFile(join(folder, name), "b", [".tds"], true)).rejects.toThrow("is a link to something else than a .tds file");
      await expect(readTextFile(join(folder, name), [".tds"])).rejects.toThrow("is a link to something else than a .tds file");
    }

    await writeTextFile(join(folder, "other.tds"), "b", [".tds"], true);
    await expect(readFile(join(folder, "shop.tds"), "utf8")).resolves.toBe("b\n");
    await expect(readFile(join(folder, "gamemode.pwn"), "utf8")).resolves.toBe("main() {}");
  });

  it("should leave a file that is there as it is, unless it is told otherwise", async () => {
    const file = join(await makeFolder(), "shop.inc");

    await writeTextFile(file, "first", [".inc"]);
    await expect(writeTextFile(file, "second", [".inc"])).rejects.toThrow("is there already, so it stays as it is. Name another file.");
    await expect(readFile(file, "utf8")).resolves.toBe("first\n");
    await writeTextFile(file, "second", [".inc"], true);
    await expect(readFile(file, "utf8")).resolves.toBe("second\n");
  });
});

describe("readTextFile", () => {
  it("should read a file whatever it was saved as", async () => {
    const file = join(await makeFolder(), "old.inc");

    await writeFile(file, Uint8Array.of(0x22, 0xE9, 0x22));
    await expect(readTextFile(file, [".inc"])).resolves.toBe("\"\u00E9\"");
  });

  it("should say what is wrong where there is none", async () => {
    await expect(readTextFile("nowhere/none.tds", [".tds"])).rejects.toThrow(/^There is no file at .*none\.tds\.$/);
    await expect(readTextFile("notes.md", [".tds", ".txt"])).rejects.toThrow("notes.md is not a .tds or .txt file.");
  });
});
