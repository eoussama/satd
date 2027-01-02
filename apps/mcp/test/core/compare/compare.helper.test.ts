import { describe, expect, it } from "vitest";
import { compareScreen } from "../../../src/core/compare/compare.helper.ts";
import { parseScreen } from "../../../src/core/screen.helper.ts";
import { BANK, STAND_IN, takePicture } from "../../builders/screen.builder.ts";



const REFERENCE = await takePicture(BANK);

// The tests draw with letters that stand in for the game's, on both sides. They are told of as the game's own would be.
const GAME = { ...STAND_IN, folder: "/game" };

/**
 * @description
 * Hold a screen against the picture of the bank
 *
 * @param text - The screen, as text
 * @param picture - Another picture
 * @returns A promise that settles with the score, and what is said of each thing that is off
 */
async function compare(text: string, picture = REFERENCE): Promise<{ readonly score: number; readonly off: Record<string, ReadonlyArray<string>> }> {
  const { compared, score } = await compareScreen(parseScreen(text), picture, GAME);

  return { score, off: Object.fromEntries(compared.filter(({ hints }) => hints.length > 0).map(({ hints, name }) => [name, hints])) };
}

describe("compareScreen", () => {
  it("should find nothing off where the two are the same, whatever world is behind", async () => {
    await expect(compare(BANK)).resolves.toEqual({ score: 100, off: {} });
  });

  it("should find nothing off in a picture of more pixels, or with other ones", async () => {
    await expect(compare(BANK, await takePicture(BANK, 1920, 1080))).resolves.toEqual({ score: 100, off: {} });
    await expect(compare(BANK, await takePicture(BANK, 1024, 768))).resolves.toMatchObject({ off: {} });
  });

  it("should say how far something has to be moved", async () => {
    const { off, score } = await compare(BANK.replace("position: 120 12", "position: 126 9"));

    expect(off).toEqual({ bank_title: ["Move it 6 to the left and 3 down."] });
    expect(score).toBeLessThan(97);
  });

  it("should say what size letters have to be", async () => {
    const { off } = await compare(BANK.replace("text: \"Cash\"; position: 14 46; letter-size: 0.24 1.05", "text: \"Cash\"; position: 14 46; letter-size: 0.3 1.3125"));

    const [, across, down] = /letter-size: ([\d.]+) ([\d.]+);$/.exec(off.cash_label?.[0] ?? "") ?? [];

    expect(Object.keys(off)).toEqual(["cash_label"]);
    expect(Math.abs(Number(across) - 0.24)).toBeLessThan(0.03);
    expect(Math.abs(Number(down) - 1.05)).toBeLessThan(0.12);
  });

  it("should say which color something has", async () => {
    const { off } = await compare(BANK.replace("\"color\" #E8B23A", "\"color\" #3A7BE8"));

    expect(off).toMatchObject({ take: ["Its color is #E8B23A in the picture, and #3A7BE8 here."] });
  });

  it("should look at each rectangle of a bar and of a frame, which nothing is laid on", async () => {
    const bar = (color: string, place = "200 200"): string => `@group health {\n  piece: bar 1;\n  piece-place: ${place} 120 14;\n  piece-screen: 1920 1080;\n  piece-settings: "full" 60 "color" ${color} "background" #202020FF;\n}\n`;
    const picture = await takePicture(bar("#40C060FF"));

    await expect(compare(bar("#40C060FF"), picture)).resolves.toEqual({ score: 100, off: {} });

    const { off, score } = await compare(bar("#C04040FF"), picture);

    expect(off).toEqual({ health_fill: ["Its color is #40C060 in the picture, and #C04040 here."] });
    expect(score).toBeLessThan(80);
    expect((await compare(bar("#40C060FF", "340 300"), picture)).score).toBeLessThan(40);
  });

  it("should miss a line of a pixel or two that the picture has in another color, also where that is large", async () => {
    const line = (color: string): string => `line { font: 4; text: "LD_SPAC:white"; position: 100 200; text-size: 200 1; color: ${color}; }\n`;
    const { off, score } = await compare(line("#FF0000"), await takePicture(line("#2040FF"), 1920, 1080));

    expect(Object.keys(off)).toEqual(["line"]);
    expect(score).toBeLessThan(60);
  });

  it("should say which color a picture of the game has that is in its place", async () => {
    const dot = (color: string): string => `dot { font: 4; text: "LD_BEAT:chit"; position: 300 200; text-size: 30 36; color: ${color}; }\n`;
    const { off, score } = await compare(dot("#FF0000"), await takePicture(dot("#2040FF")));

    expect(off).toEqual({ dot: [expect.stringMatching(/^Its color is #[\dA-F]{6} in the picture, and #[\dA-F]{6} here\.$/)] });
    expect(score).toBeLessThan(80);
  });

  it("should know a text in its place that is dark on light in one of the two and light on dark in the other", async () => {
    const line = (color: string): string => `box { font: 4; text: "LD_SPAC:white"; position: 90 90; text-size: 240 60; color: #808080; }\nline { text: "Hello there"; position: 100 100; letter-size: 0.6 2.4; color: ${color}; shadow: 0; }\n`;
    const picture = await takePicture(line("#101010"));
    const { compared } = await compareScreen(parseScreen(line("#FFFFFF")), picture, GAME);
    const standIn = await compareScreen(parseScreen(line("#FFFFFF")), picture, STAND_IN);

    expect(compared.find(({ name }) => name === "line")?.hints).toEqual([expect.stringMatching(/^Its letters look #[01][\dA-F][01][\dA-F][01][\dA-F] in the picture/)]);
    expect(standIn.compared.find(({ name }) => name === "line")?.hints).toEqual([expect.stringMatching(/^It is there, in another color/)]);
  });

  it("should say where the edges of a panel are, also of one that is seen through", async () => {
    const glass = "back { position: 200 100; text-size: 440 0; letter-size: 0 13; use-box: true; box-color: #10141F90; }\n";
    const { off, score } = await compare(glass.replace("200 100", "210 100").replace("0 13", "0 14"), await takePicture(glass));

    expect(off.back).toEqual([expect.stringMatching(/^Its left edge is at 19[78](?:\.5)? in the picture, and at 208(?:\.5)? here\.$/), expect.stringMatching(/^Its bottom edge is at [\d.]+ in the picture, and at [\d.]+ here\.$/)]);
    expect(score).toBeLessThan(97);
  });

  it("should say how wide a panel is that is narrower here, where the picture has more of it beside the edge", async () => {
    const glass = "back { position: 200 100; text-size: 440 0; letter-size: 0 13; use-box: true; box-color: #10141F90; }\n";
    const { off } = await compare(glass.replace("440 0", "420 0"), await takePicture(glass));

    expect(off.back).toEqual([expect.stringMatching(/^Its right edge is at 44[12](?:\.5)? in the picture, and at 42[12](?:\.5)? here\.$/)]);
  });

  it("should find nothing off in what reaches to the border of the screen, whatever else is near that", async () => {
    const bar = "bar { font: 4; text: \"LD_SPAC:white\"; position: 0 0; text-size: 640 24; color: #E8ECF2; }\nstrip { font: 4; text: \"LD_SPAC:white\"; position: 0 0; text-size: 20 24; color: #10141F; }\nfoot { font: 4; text: \"LD_SPAC:white\"; position: 0 424; text-size: 640 24; color: #E8ECF2; }\n";

    await expect(compare(bar, await takePicture(bar))).resolves.toEqual({ score: 100, off: {} });
  });

  it("should miss a text the picture does not have, also one that is seen through", async () => {
    const text = (color: string): string => `${BANK}\nghost { text: "Not there"; position: 60 60; letter-size: 0.4 1.6; color: ${color}; shadow: 0; }\n`;

    for (const color of ["#FFFFFF", "#FFFFFF80", "#40404060"]) {
      const { off } = await compare(text(color));

      expect([color, off.ghost]).toEqual([color, [expect.stringContaining("Nothing like it is there in the picture")]]);
    }

    await expect(compare(text("#FFFFFF80"), await takePicture(text("#FFFFFF80")))).resolves.toEqual({ score: 100, off: {} });
  });

  it("should take no part of the canvas that goes past it, as that of a screen 480 high would", async () => {
    await expect(compareScreen(parseScreen(BANK), REFERENCE, GAME, { x: 0, y: 0, width: 640, height: 480 })).rejects.toThrow("The area goes past the screen, which is 640 wide and 448 high");
  });

  it("should say which font a text has", async () => {
    const wide = BANK.replace("letter-size: 0.4 1.6; alignment: center;", "letter-size: 0.4 1.6; alignment: center; font: 2;");
    const { off } = await compare(BANK, await takePicture(wide));

    expect(off).toEqual({ bank_title: ["It looks more like font: 2; in the picture."] });
  });

  it("should say that something is not there, and find little that is right in another screen", async () => {
    const { off } = await compare(BANK.replace("\"Cash\"", "\"Owed\""));

    expect(off).toEqual({ cash_label: [expect.stringMatching(/Nothing like it is there|does not look the same|another size|another font|looks more like/)] });
    expect((await compare("a { text: \"Hello there\"; position: 100 300; letter-size: 0.5 2; }\nb { font: 4; text: \"LD_SPAC:white\"; position: 20 20; text-size: 90 60; color: #FF0000; }")).score).toBeLessThan(40);
  });

  it("should take a picture of a part of the screen for that part", async () => {
    const area = { x: 160, y: 112, width: 320, height: 224 };
    const { height, pixels, width } = REFERENCE;
    const [left, top] = [width / 4, height / 4];
    const part = { width: width / 2, height: height / 2, pixels: Uint8Array.from({ length: width * height }, (_, index) => pixels[((top + Math.floor(index / 4 / (width / 2))) * width + left + Math.floor(index / 4) % (width / 2)) * 4 + index % 4] ?? 0) };
    const { compared, score } = await compareScreen(parseScreen(BANK), part, GAME, area);

    expect(score).toBe(100);
    expect(compared.flatMap(({ hints }) => hints)).toEqual([]);
  });

  it("should show both pictures at once, with a frame around what is off", async () => {
    const { isStacked, picture } = await compareScreen(parseScreen(BANK.replace("position: 120 12", "position: 130 12")), REFERENCE, GAME);

    expect([picture.width, picture.height, isStacked]).toEqual([1280, 720 * 2 + 8, true]);

    const isFramed = Array.from({ length: 1280 * 720 }, (_, index) => (728 * 1280 + index) * 4).some(at => picture.pixels[at] === 255 && (picture.pixels[at + 1] === 60 || picture.pixels[at + 1] === 190) && (picture.pixels[at + 2] === 60 || picture.pixels[at + 2] === 40));

    expect(isFramed).toBe(true);
  });
});
