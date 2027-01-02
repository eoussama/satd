import type { IAnswer, IGameSource } from "../../src/types/index.ts";

import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openLink, readLink } from "@satd/link";
import { cutPicture, encodePng } from "@satd/picture";
import { TEMPLATES } from "@satd/template";
import { beforeAll, describe, expect, it } from "vitest";
import { openGame } from "../../src/core/game.helper.ts";
import { TOOLS } from "../../src/tools/index.ts";
import { buildGame } from "../builders/game.builder.ts";
import { BANK, STAND_IN, takePicture } from "../builders/screen.builder.ts";



let folder = "";

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "satd-tools-"));
  await writeFile(join(folder, "bank.tds"), BANK);
});

/**
 * @description
 * Use a tool as an AI does: what it is given is checked first, and what is left out filled in
 *
 * @param name - What it is called
 * @param given - What it is given
 * @param game - What the server draws with, nothing of the game unless given
 * @returns A promise that settles with the answer
 */
async function use(name: string, given: Readonly<Record<string, unknown>> = {}, game: IGameSource = STAND_IN): Promise<IAnswer> {
  const tool = TOOLS.find(one => one.name === name);

  if (tool === undefined) {
    throw new Error(`There is no tool ${name}`);
  }

  return tool.run(tool.input.parse(given), game);
}

describe("the tools", () => {
  it("should each have a name of its own, and say what it does and what it takes", () => {
    expect(new Set(TOOLS.map(({ name }) => name)).size).toBe(TOOLS.length);

    for (const { description, input, name } of TOOLS) {
      expect(name).toMatch(/^[a-z]+(?:_[a-z]+)*$/);
      expect(description.length).toBeGreaterThan(80);
      expect(Object.values(input.shape).every(field => (field as { readonly description?: string }).description !== undefined)).toBe(true);
    }
  });

  it("should change nothing where they say so", () => {
    expect(TOOLS.filter(({ isReading }) => !isReading).map(({ name }) => name).toSorted()).toEqual(["export_pawn", "import_pawn", "open_in_editor", "start_from_template", "write_screen"]);
  });

  it("should say which can write over a file that is there", () => {
    expect(TOOLS.filter(({ isReplacing }) => isReplacing).map(({ name }) => name).toSorted()).toEqual(["export_pawn", "write_screen"]);
  });
});

describe("write_screen", () => {
  it("should write nothing where the text is no screen, and say what is wrong with it", async () => {
    const file = join(await mkdtemp(join(tmpdir(), "satd-tools-")), "shop.tds");

    await expect(use("write_screen", { file, text: "a { txt: \"x\"; }" })).rejects.toThrow(/^That is no screen, so nothing was written[\s\S]*There is no property "txt"/);
    await expect(readFile(file)).rejects.toThrow("ENOENT");
  });

  it("should write the screen as it was written, say what is wrong and show it", async () => {
    const file = join(folder, "new/shop.tds");
    const { picture, text } = await use("write_screen", { file, text: `${BANK}\nlast { txt: "x"; }` });

    await expect(readFile(file, "utf8")).resolves.toBe(`${BANK}\nlast { txt: "x"; }\n`);
    expect(text).toContain(`Written to ${file}.`);
    expect(text).toContain("There is no property \"txt\"");
    expect([picture?.width, picture?.height]).toEqual([1280, 720]);
  });

  it("should say what it needs where there is no text", async () => {
    await expect(use("write_screen", { file: join(folder, "x.tds") })).rejects.toThrow("Give the whole screen as `text`");
  });
});

describe("look_at_screen", () => {
  it("should show a part close up, on a screen of more pixels", async () => {
    const { picture } = await use("look_at_screen", { file: join(folder, "bank.tds"), area: { x: 200, y: 220, width: 240, height: 40 } });

    expect(picture?.width).toBe(960);
  });

  it("should lay the screen over a picture, and say so where that is none", async () => {
    const shot = join(folder, "red.png");

    await writeFile(shot, await encodePng(2, 2, Uint8Array.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255])));

    const { picture } = await use("look_at_screen", { text: BANK, behind: shot });

    expect(Array.from(picture?.pixels.subarray(0, 4) ?? [])).toEqual([255, 0, 0, 255]);
    await writeFile(join(folder, "no.png"), "nothing");
    await expect(use("look_at_screen", { text: BANK, behind: join(folder, "no.png") })).rejects.toThrow(/PNG/);
    await expect(use("look_at_screen", { text: BANK, behind: join(folder, "bank.tds") })).rejects.toThrow("is not a .png or .jpg or .jpeg file");
  });

  it("should say that there is nothing to see of an empty screen", async () => {
    await expect(use("look_at_screen", { text: "// nothing" })).resolves.toMatchObject({ picture: null, text: expect.stringContaining("There is nothing to see") as string });
  });
});

describe("check_screen", () => {
  it("should say what is wrong, without a picture", async () => {
    await expect(use("check_screen", { file: join(folder, "bank.tds") })).resolves.toEqual({ text: expect.stringMatching(/^(?:Nothing is wrong with it\.|- note: )/) as string, picture: null });
  });
});

describe("measure_text", () => {
  it("should say how wide texts are, and the size that fits", async () => {
    const { text } = await use("measure_text", { texts: ["Buy", "A much longer text"], size: [0.3, 1.2], room: 60 });
    const [, across, down] = /letter-size: ([\d.]+) ([\d.]+); keeps the shape/.exec(text) ?? [];

    expect(text).toMatch(/- "Buy": [\d.]+ wide, its letters from 2\.7 to [\d.]+ under its position\n- "A much longer text": [\d.]+ wide.*, which is [\d.]+ too wide/);
    expect(Number(down) / Number(across)).toBeCloseTo(4, 1);

    const again = await use("measure_text", { texts: ["A much longer text"], size: [Number(across), Number(down)], room: 60 });

    expect(again.text).toContain("so they fit");
  });
});

describe("compare_with_picture", () => {
  it("should give a score, and what to change", async () => {
    const shot = await takePicture(BANK);
    const picture = join(folder, "shot.png");

    await writeFile(picture, await encodePng(shot.width, shot.height, shot.pixels));
    await expect(use("compare_with_picture", { file: join(folder, "bank.tds"), picture })).resolves.toMatchObject({ text: expect.stringMatching(/^100 of 100\. The picture is on top, and the screen under it\./) as string });

    const { text } = await use("compare_with_picture", { text: BANK.replace("position: 226 46", "position: 218 46"), picture });

    expect(text).toMatch(/- cash \(\d+\): Move it 8 to the right\./);
    await expect(use("compare_with_picture", { text: "<div>Cash</div>", picture })).rejects.toThrow(/^There is no TextDraw in it, so there is nothing to compare\.\n- line 1: /);

    const corner = await takePicture(BANK, 1280, 960);
    const part = cutPicture(corner, { x: 1180, y: 860, width: 100, height: 100 });

    await writeFile(picture, await encodePng(part.width, part.height, part.pixels));
    await expect(use("compare_with_picture", { file: join(folder, "bank.tds"), picture, area: { x: 590, y: 400, width: 50, height: 46 } })).resolves.toMatchObject({ text: expect.stringContaining("so nothing was compared") as string });
  });
});

describe("find", () => {
  it("should find pictures, models and colors, and show them where it knows the game", async () => {
    await expect(use("find", { what: "picture", words: "money" })).resolves.toMatchObject({ picture: null, text: expect.stringContaining("hud:radar_cash") as string });
    await expect(use("find", { what: "color", words: "red" })).resolves.toMatchObject({ text: expect.stringContaining("#FF0000") as string });
    await expect(use("find", { what: "picture", words: "qwertz" })).resolves.toMatchObject({ text: expect.stringContaining("Nothing was found for \"qwertz\"") as string });

    const { picture } = await use("find", { what: "picture", words: "money" }, await openGame(await buildGame()));

    expect(picture?.width).toBe(1280);
  });
});

describe("start_from_template", () => {
  it("should give each template whole, short enough to read, and in the color that is asked for", async () => {
    for (const { id, sheet } of TEMPLATES) {
      const { picture, text } = await use("start_from_template", { template: id, color: "#123456" });

      expect(text).toContain("$accent: #123456FF;");
      expect(text.length).toBeLessThan(sheet.length);
      expect(picture).not.toBeNull();
    }
  });

  it("should write it into a file that is not there yet, and take no color that is none", async () => {
    const file = join(folder, "login.tds");

    await use("start_from_template", { template: "login", file });
    await expect(use("start_from_template", { template: "login", file })).rejects.toThrow("is there already");
    await expect(use("start_from_template", { template: "login", color: "blueish" })).rejects.toThrow("is no color");
  });
});

describe("export_pawn and import_pawn", () => {
  it("should make code of a screen, and a screen of the code", async () => {
    const into = join(folder, "bank.inc");
    const { text } = await use("export_pawn", { file: join(folder, "bank.tds"), name: "Bank", into });
    const code = await readFile(into, "utf8");

    expect(text).toMatch(/^Written to .*bank\.inc, \d+ lines\./);
    expect(code).toContain("ShowBank(");
    await expect(use("export_pawn", { file: join(folder, "bank.tds"), into })).rejects.toThrow("over: true");

    const back = join(folder, "back.tds");

    await expect(use("import_pawn", { script: into, into: back })).resolves.toMatchObject({ text: expect.stringContaining("16 TextDraws.") as string });
    await expect(readFile(back, "utf8")).resolves.toMatch(/bank_title \{\n(?! {2}id:)/);
    // Some AI apps give something for everything they could give.
    await expect(use("import_pawn", { code: "", script: into, name: "", into: "" })).resolves.toMatchObject({ text: expect.stringMatching(/@name "Imported";[\s\S]*bank_title \{/) as string });
    await expect(use("export_pawn", { file: join(folder, "bank.tds"), text: "", name: "", into: "" })).resolves.toMatchObject({ text: expect.stringContaining("ShowScreen(") as string });
  });

  it("should give the code itself where no file is named, for SA-MP too", async () => {
    await expect(use("export_pawn", { text: "a { text: \"x\"; color: #FF0000; }", target: "samp", functions: false })).resolves.toMatchObject({ text: expect.stringMatching(/^```pawn\n[\s\S]*TextDrawColor\(a, /) as string });
    await expect(use("export_pawn", { text: "// nothing" })).rejects.toThrow("there is no code to make");
  });

  it("should say what is missing where there is no code, or nothing in it", async () => {
    await expect(use("import_pawn", {})).rejects.toThrow("Give the code as `code`");
    await expect(use("import_pawn", { code: "", script: "", into: "" })).rejects.toThrow("Give the code as `code`");
    await expect(use("import_pawn", { code: "main() {}" })).rejects.toThrow("No TextDraw is created");
  });
});

describe("open_in_editor", () => {
  it("should give a link that holds the whole screen", async () => {
    const { text } = await use("open_in_editor", { file: join(folder, "bank.tds"), browser: false });
    const [, packed] = readLink(text.trim());

    expect(text).toMatch(/^https:\/\/satd\.ouss\.es\/#screen=1/);

    const [, sheet] = await openLink(packed!);

    expect(sheet).toContain("text: \"Los Santos Bank\";");
  });

  it("should lock it with a password where one is given", async () => {
    const { text } = await use("open_in_editor", { file: join(folder, "bank.tds"), password: "it is ours", browser: false });
    const [, packed] = readLink(text.trim());

    expect(text).toMatch(/#screen=2/);
    expect((await openLink(packed!, "another"))[0]).not.toBeNull();
    expect((await openLink(packed!, "it is ours"))[1]).toContain("Los Santos Bank");
  });

  it("should say what to do with one that is too large, and with an empty one", async () => {
    let seed = 1;

    // Letters that nothing makes shorter: each comes of the one before, and none of them is like any other for long.
    const large = Array.from({ length: 700 }, (_, index) => `t${index} { text: "${Array.from({ length: 90 }, () => {
      seed = seed * 48_271 % 2_147_483_647;

      return (seed % 36).toString(36);
    }).join("")}"; }`).join("\n");

    await expect(use("open_in_editor", { text: large, browser: false })).rejects.toThrow("too large for a link");
    await expect(use("open_in_editor", { text: "// nothing", browser: false })).rejects.toThrow("there is nothing to open");
  });
});
