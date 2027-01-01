import { createDocument, createTextDraw, DEFAULT_TEXTDRAW, EAlignment, EScope, ESeverity, parseDocument, serializeDocument } from "@satd/model";
import { EPawnProperty, exportPawn } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { countTakenNames, readScript } from "./reading.helper.ts";



const SCRIPT = `new PlayerText:hud[MAX_PLAYERS][2];

hud[playerid][0] = CreatePlayerTextDraw(playerid, baseX,
  20.0, "Speed");
PlayerTextDrawFont(playerid, hud[playerid][0], 2);
PlayerTextDrawAlignment(playerid, hud[playerid][0], 0);
hud[playerid][1] = CreatePlayerTextDraw(playerid, 320.0, 240.0, "km/h");
TextDrawSetString(gLogo, "SATD");
`;

describe("what is read of Pawn code", () => {
  it("should be the TextDraws it creates, each with what the code calls it and where", () => {
    const { textdraws } = readScript(SCRIPT);

    expect(textdraws.map(found => [found.textdraw.name, found.handle, found.range, found.severity])).toEqual([
      ["hud_0", "hud[playerid][0]", { start: 2, end: 4 }, ESeverity.WARNING],
      ["hud_1", "hud[playerid][1]", { start: 6, end: 7 }, null],
    ]);
    expect(textdraws[0]?.textdraw).toMatchObject({ scope: EScope.PLAYER, font: 2, position: { x: 0, y: 20 }, alignment: EAlignment.LEFT, text: "Speed" });
  });

  it("should tell what could not be read, with why and the line it is on, under the TextDraw or the code it is about", () => {
    const { unread } = readScript(SCRIPT);

    expect(unread.map(note => [note.title, note.place, note.range])).toEqual([
      ["hud_0", "Line 3", { start: 2, end: 3 }],
      ["TextDrawSetString(gLogo, \"SATD\")", "Line 8", { start: 7, end: 8 }],
    ]);
    expect(unread[0]?.message).toContain("baseX");
    expect(unread[1]?.message).toContain("does not create");
  });

  it("should tell the colors the code has a name for by what they are called in a palette, and which of a TextDraw go by one", () => {
    const { colors, guessed, textdraws, unread } = readScript("#define COLOR_GOLD 0xF2C14EFF\n#define COLOR_OTHER 1\nconst C_INK = 5;\na = TextDrawCreate(1.0, 2.0, \"A\");\nTextDrawColor(a, COLOR_GOLD);\nTextDrawBackgroundColor(a, (C_INK & 0xFFFFFF00) | 9);\nTextDrawBoxColor(a, 7);");

    expect(colors).toEqual([{ define: "COLOR_GOLD", name: "COLOR_GOLD", color: 0xF2C14EFF }, { define: "C_INK", name: "C_INK", color: 5 }]);
    expect(textdraws[0]?.named).toEqual({ color: { define: "COLOR_GOLD" }, backgroundColor: { define: "C_INK", alpha: 9 } });
    expect(textdraws[0]?.read.arguments).toEqual({});
    expect([...unread, ...guessed]).toEqual([]);
    expect(readScript(SCRIPT).colors).toEqual([]);
  });

  it("should not tell of what shows, hides and destroys TextDraws, which sets nothing of how they look", () => {
    const { textdraws, unread, guessed } = readScript("new Text:td[2];\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");\ntd[1] = TextDrawCreate(1.0, 2.0, \"B\");\nfor (new i; i < 2; i++) { TextDrawShowForPlayer(playerid, td[i]); TextDrawHideForAll(td[i]); TextDrawDestroy(td[i]); }\nTextDrawShowForAll(gLogo);");

    expect(textdraws.map(found => found.severity)).toEqual([null, null]);
    expect([...unread, ...guessed]).toEqual([]);
  });

  it("should tell a call for whichever of an array the script picks as it runs from one for a TextDraw the code does not create", () => {
    const { unread } = readScript(`hud[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, "A");
for (new i; i < 2; i++) PlayerTextDrawFont(playerid, hud[playerid] [ i ], 2);
PlayerTextDrawFont(playerid, hud[playerid][1], 2);
PlayerTextDrawFont(playerid, hud[playerid], 2);
PlayerTextDrawFont(playerid, myhud[playerid][i], 2);
PlayerTextDrawFont(pid, hud[pid][i + 1], 2);`);

    expect(unread.map(note => [note.place, note.message])).toEqual([
      ["Line 2", "The code does not tell which TextDraw hud[playerid] [ i ] is, so nothing is read of PlayerTextDrawFont."],
      ["Line 3", expect.stringContaining("does not create")],
      ["Line 4", expect.stringContaining("does not create")],
      ["Line 5", expect.stringContaining("does not create")],
      ["Line 6", expect.stringContaining("does not tell which TextDraw hud[pid][i + 1] is")],
    ]);
  });

  it("should tell apart what was read as something the code does not plainly say", () => {
    const { guessed } = readScript(SCRIPT);

    expect(guessed.map(note => [note.title, note.place])).toEqual([["hud_0", "Line 6"]]);
    expect(guessed[0]?.message).toContain("alignment is 0");
  });

  it("should remember the setters the code had, what it computed with what stands in its place, and what it keeps each in", () => {
    const { textdraws } = readScript(SCRIPT);
    const home = { player: "playerid", setter: null, players: [0], declaration: "new PlayerText:hud[MAX_PLAYERS][2]", turn: 0, isCopy: false };

    expect(textdraws[0]?.read).toEqual({
      setters: [EPawnProperty.FONT, EPawnProperty.ALIGNMENT],
      arguments: { "position.x": { source: "baseX", value: 0 } },
      home: { ...home, handle: "hud[playerid][0]", array: { place: 0, size: 2, taken: [] } },
    });
    expect(textdraws[1]?.read).toEqual({ setters: [], arguments: {}, home: { ...home, handle: "hud[playerid][1]", array: { place: 1, size: 2, taken: [] } } });
  });

  it("should remember with a computed argument the value the TextDraw holds for it, whatever kind of value that is", () => {
    const { textdraws } = readScript("td = TextDrawCreate(1.0, 2.0, \"%d km/h\", speed);\nTextDrawLetterSize(td, 0.25, height);\nTextDrawColor(td, color);\nTextDrawSetProportional(td, isWide);");

    expect(textdraws[0]?.read.arguments).toEqual({
      "text": { source: "\"%d km/h\", speed", value: "%d km/h" },
      "letterSize.y": { source: "height", value: DEFAULT_TEXTDRAW.letterSize.y },
      "color": { source: "color", value: DEFAULT_TEXTDRAW.color },
      "proportional": { source: "isWide", value: true },
    });
  });

  it("should read a whole number as the float a script gets for it, with nothing to say of it", () => {
    const { textdraws, unread, guessed } = readScript("car = TextDrawCreate(20, -1, \"_\");\nTextDrawSetPreviewRot(car, -6, 5, 25, 1.0);");

    expect(textdraws[0]?.textdraw).toMatchObject({ position: { x: 20, y: -1 }, preview: { rotation: { x: -6, y: 5, z: 25 } } });
    expect([...unread, ...guessed]).toEqual([]);
  });

  it("should not read a float that is no number, which a document could not hold, and should keep it as written", () => {
    const { textdraws, unread, guessed } = readScript("car = TextDrawCreate(1.0, 2.0, \"_\");\nTextDrawSetPreviewRot(car, Float:-6, bool:5, 25.0, 1.0);");

    expect(textdraws[0]?.textdraw.preview.rotation).toEqual({ x: 0, y: expect.closeTo(0) as number, z: 25 });
    expect(textdraws[0]?.read.arguments).toEqual({ "preview.rotation.x": { source: "Float:-6", value: 0 } });
    expect(unread.map(note => note.message)).toEqual([expect.stringMatching(/^The value of rotation x is given as Float:-6.*kept as written\.$/)]);
    expect(guessed.map(note => note.message)).toEqual([expect.stringContaining("The value of rotation y")]);

    const document = createDocument({ name: "HUD", textdraws: textdraws.map(found => found.textdraw) });

    expect(parseDocument(serializeDocument(document))).toEqual([null, document]);
  });

  it("should keep a text that ends in a space as the code has it, and tell that it is shown and exported without", () => {
    const { textdraws, unread, guessed } = readScript("a = TextDrawCreate(1.0, 2.0, \"Hello \");\nb = TextDrawCreate(1.0, 2.0,\n  \" \");\nc = TextDrawCreate(1.0, 2.0, \"\");\nd = TextDrawCreate(1.0, 2.0, \" Hi ~n~\");\ne = TextDrawCreate(1.0, 2.0, \"ld_spac:white \");\nTextDrawFont(e, 4);");

    expect(textdraws.map(found => [found.textdraw.text, found.severity])).toEqual([["Hello ", ESeverity.WARNING], [" ", ESeverity.WARNING], ["", ESeverity.WARNING], [" Hi ~n~", null], ["ld_spac:white ", ESeverity.WARNING]]);
    expect(unread).toEqual([]);
    expect(guessed.map(note => [note.title, note.place, note.message])).toEqual([
      ["a", "Line 1", "A SA-MP server sends the space at its end, and the game then draws no last line. It is shown and exported without the space."],
      ["b", "Line 3", "There is nothing in the text, and the game draws no line for it. It is shown and exported as _, a blank line."],
      ["c", "Line 4", "There is nothing in the text, and the game draws no line for it. It is shown and exported as _, a blank line."],
      ["e", "Line 6", "A SA-MP server sends the space at its end, and the game then finds no texture. It is shown and exported without the space."],
    ]);
  });

  it("should tell a text whose letters no byte stands for from one the code computes, and what to do about it", () => {
    const { unread } = readScript("a = TextDrawCreate(1.0, 2.0, \"\u041F\u0440\u0438\u0432\u0435\u0442\");\nb = TextDrawCreate(1.0, 2.0, GetTitle());");

    expect(unread.map(note => note.message)).toEqual([
      "A script has no byte for \u041F, \u0440, \u0438, \u0432 and 2 more. Open a file of it that is saved in the code page of its language, such as Windows-1251. Until then the text is kept as written.",
      expect.stringContaining("GetTitle()"),
    ]);
  });

  it("should have nothing to say of a text the code computes, which is written back as it is", () => {
    const { textdraws, guessed } = readScript("a = TextDrawCreate(1.0, 2.0, \"Score: %d \", score);");

    expect(textdraws[0]?.textdraw.text).toBe("Score: %d ");
    expect(guessed).toEqual([]);
  });

  it("should give everything the package says a place among the two", () => {
    const { unread, guessed } = readScript(`${SCRIPT}/* open`);

    expect(new Set([...unread, ...guessed].map(note => note.key)).size).toBe(4);
    expect(unread.at(-1)).toMatchObject({ title: "/* open", place: "Line 9" });
  });

  it("should be nothing for code that creates none, for no code, and for what is no code", () => {
    expect(readScript("")).toEqual({ source: "", textdraws: [], colors: [], unread: [], guessed: [] });
    expect(readScript("main() { print(\"hi\"); }").textdraws).toEqual([]);
    expect(readScript("{\"version\":1}").textdraws).toEqual([]);
  });

  it("should count the names a document has already", () => {
    const document = createDocument({ name: "HUD", textdraws: [createTextDraw({ id: "a", name: "hud_1" }), createTextDraw({ id: "b", name: "Logo" })] });

    expect(countTakenNames(readScript(SCRIPT), document)).toBe(1);
    expect(countTakenNames(readScript(exportPawn(document.textdraws).code), document)).toBe(2);
    expect(countTakenNames(readScript(""), document)).toBe(0);
  });
});
