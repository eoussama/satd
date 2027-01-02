import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseScreen, readScreen, writeScreen } from "../../src/core/screen.helper.ts";
import { BANK } from "../builders/screen.builder.ts";



describe("parseScreen", () => {
  it("should lay out what a text only says the kind of, from the origin of its group", () => {
    const { document, problems } = parseScreen(BANK);

    expect(problems).toEqual([]);
    expect(document.textdraws).toHaveLength(6 + 3 + 7);
    expect(document.groups.find(({ name }) => name === "card")?.piece?.place).toEqual({ x: 200, y: 120 });
  });

  it("should tell where something is wrong in the text that was written, and not in the longer one", () => {
    const { problems } = parseScreen(`${BANK}\nlast {\n  txt: "x";\n}\n`);

    expect(problems).toMatchObject([{ line: BANK.split("\n").length + 2, column: 3 }]);
  });

  it("should take the names of the parts as they are said, and find nothing wrong with the line that says them", () => {
    const { document, problems } = parseScreen("@group card {\n  piece: panel 1;\n  piece-place: 0 0 100 50;\n  piece-screen: 1920 1080;\n  piece-names: \"shop_card_*\";\n}\n");

    expect(problems).toEqual([]);
    expect(document.textdraws.map(({ name }) => name)).toContain("shop_card_fill");
  });

  it("should say of a ready-made group that it lacks a line, for nothing of it is drawn then", () => {
    const { document, problems } = parseScreen("a { text: \"x\"; }\n\n@group card { piece: panel 1; piece-place: 0 0 100 50; }\n");

    expect(document.textdraws).toHaveLength(1);
    expect(problems).toMatchObject([{ line: 3, column: 15, message: expect.stringContaining("piece-screen") as string }]);
  });

  it("should take the text out of the code block an AI puts around it", () => {
    expect(parseScreen("```text\na { text: \"x\"; }\n```\n")).toMatchObject({ problems: [], document: { textdraws: [{ name: "a" }] } });
    expect(parseScreen("a { text: \"x\"; }\r\nb { text: \"y\"; }\r\n").document.textdraws).toHaveLength(2);
    expect(parseScreen("Here it is:\n```\na { text: \u201CHi\u201D; }\n```\nHave fun!")).toMatchObject({ source: "a { text: \"Hi\"; }\n", problems: [], document: { textdraws: [{ text: "Hi" }] } });
  });

  it("should tell a screen from any other text, also one of which nothing is drawn", () => {
    expect([BANK, "@group card { piece: panel 1; }", "@palette Main { $gold: #F2C14E; }"].map(text => parseScreen(text).isScreen)).toEqual([true, true, true]);
    expect(["", "My notes of today.", "my notes { todo }", "public OnGameModeInit()\n{\n\treturn 1;\n}\n", "{ \"name\": \"satd\" }"].map(text => parseScreen(text).isScreen)).toEqual([false, false, false, false, false]);
  });
});

describe("readScreen", () => {
  it("should read a file, and a text in place of one", async () => {
    const file = join(await mkdtemp(join(tmpdir(), "satd-test-")), "bank.tds");

    await writeFile(file, BANK);

    await expect(readScreen({ file })).resolves.toMatchObject({ document: { name: "Bank" } });
    await expect(readScreen({ text: BANK })).resolves.toMatchObject({ document: { name: "Bank" } });
  });

  it("should say what to do where there is no screen, and read no other kind of file", async () => {
    await expect(readScreen({})).rejects.toThrow("Give the screen as `file`");
    await expect(readScreen({ file: "nowhere/none.tds" })).rejects.toThrow("There is no file at");
    await expect(readScreen({ file: "/etc/passwd" })).rejects.toThrow("is not a .tds or .txt file");
  });
});

describe("writeScreen", () => {
  const makeFile = async (): Promise<string> => join(await mkdtemp(join(tmpdir(), "satd-test-")), "card.tds");

  it("should write over the screen that was there, also one that has nothing but what comes ready-made, be it wrong", async () => {
    const file = await makeFile();
    const card = "@group card { piece: panel 1; piece-place: 0 0 100 50; piece-screen: 1920 1080; }\n";

    for (const text of [card.replace("piece-screen: 1920 1080; ", ""), card, `\`\`\`text\n${card.replace("100 50", "120 60")}\`\`\``]) {
      await expect(writeScreen(file, parseScreen(text))).resolves.toBe(file);
    }

    await expect(readFile(file, "utf8")).resolves.toBe(card.replace("100 50", "120 60"));
  });

  it("should leave any other file as it is", async () => {
    const file = await makeFile();

    await writeFile(file, "My notes of today.");
    await expect(writeScreen(file, parseScreen(BANK))).rejects.toThrow("holds no screen, so it stays as it is");
    await expect(readFile(file, "utf8")).resolves.toBe("My notes of today.");
  });
});
