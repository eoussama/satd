/*
 * Draws the letters the server paints with while it knows no files of the game: every glyph of the two sheets, from open fonts, each as high as the one of the game is,
 * and as wide as it is in its own font, brought to how wide the letters of the game are on the whole. None of it is made from the game's files.
 * Run it with `pnpm --filter @eoussama/satd-mcp letters`, which needs the browser of the end-to-end tests. What it makes is kept in src/data/letters.json.
 */
/// <reference lib="dom" />
import type { TFontSheet } from "@satd/fonts";
import type { TTextFont } from "@satd/model";

import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import process from "node:process";
import { deflateSync } from "node:zlib";
import { chromium } from "@playwright/test";
import { decodeText, FONT_SOURCES, getGlyph, SHEET_SIZE, SLOT_COUNT } from "@satd/fonts";



/**
 * @description
 * How a font of the game is stood in for: in what weight and style of Inter, where its capitals begin and end in a cell of 40 rows, how wide a letter is on average, and whether it has capitals alone
 */
const LOOKS = [
  { font: 0, style: "italic 500", top: 8, bottom: 35, average: 11.5, isCapital: false },
  { font: 1, style: "600", top: 9, bottom: 29.5, average: 17.3, isCapital: false },
  { font: 2, style: "600", top: 11, bottom: 29.5, average: 23.4, isCapital: true },
  { font: 3, style: "italic 900", top: 8, bottom: 31.5, average: 18.4, isCapital: true },
] as const;

/**
 * @description
 * What the letters are measured with for how wide they are on average
 */
const SAMPLE = "The quick brown fox jumps over the lazy dog and runs into the bank";

const require = createRequire(import.meta.url);
const inter = ["normal", "italic"].map(style => [style, readFileSync(require.resolve(`@fontsource-variable/inter/files/inter-latin-wght-${style}.woff2`)).toString("base64")] as const);

const glyphs = LOOKS.map((look) => {
  const source = FONT_SOURCES[look.font satisfies TTextFont];
  const bytes = Array.from({ length: 224 }, (_, index) => index + 32);

  return { ...look, sheet: source.sheet, table: source.table, glyphs: bytes.flatMap((byte) => {
    const { cell, slot } = getGlyph(source, byte);
    const letter = decodeText([byte]);

    return letter.length === 1 && letter.charCodeAt(0) < 0xE000 ? [{ letter: look.isCapital ? letter.toUpperCase().slice(0, 1) : letter, cell, slot }] : [];
  }) };
});

const browser = await chromium.launch();
const page = await browser.newPage();

await page.setContent(`<style>${inter.map(([style, file]) => `@font-face { font-family: Inter; font-style: ${style}; font-weight: 100 900; src: url(data:font/woff2;base64,${file}); }`).join(" ")}</style>`);

const drawn = await page.evaluate(async ({ looks, sample, size }) => {
  await Promise.all(looks.map(async ({ style }) => document.fonts.load(`${style} 40px Inter`)));

  const sheets = new Map<string, OffscreenCanvasRenderingContext2D>();
  const widths: Record<string, Record<number, number>> = {};

  for (const look of looks) {
    const context = sheets.get(look.sheet) ?? new OffscreenCanvas(size, size).getContext("2d", { willReadFrequently: true })!;

    sheets.set(look.sheet, context);
    context.textBaseline = "alphabetic";
    context.fillStyle = "#FFFFFF";
    context.font = `${look.style} 100px Inter`;

    const height = context.measureText("H").actualBoundingBoxAscent;
    const scale = (look.bottom - look.top) / height;
    const text = look.isCapital ? sample.toUpperCase() : sample;
    const wide = look.average * text.length / [...text].reduce((sum, letter) => sum + context.measureText(letter).width, 0);
    const seen = new Set<number>();
    const table = widths[look.table] ??= {};

    for (const { cell, letter, slot } of look.glyphs) {
      const width = Math.max(4, Math.min(32, Math.round(context.measureText(letter).width * wide)));

      table[slot] ??= width;

      if (cell === null || seen.has(cell)) {
        continue;
      }

      seen.add(cell);
      context.save();
      context.beginPath();
      context.rect(cell % 16 * 32, Math.floor(cell / 16) * 40, 32, 40);
      context.clip();
      context.translate(cell % 16 * 32, Math.floor(cell / 16) * 40 + look.bottom);
      context.scale((table[slot] ?? width) / Math.max(1, context.measureText(letter).width), scale);
      context.fillText(letter, 0, 0);
      context.restore();
    }
  }

  const pictures = await Promise.all(Array.from(sheets, async ([sheet, context]) => {
    // The cover of a pixel is its alpha, which a picture of grays holds in a third of the room.
    const { data } = context.getImageData(0, 0, size, size);

    return [sheet, Array.from({ length: size * size }, (_, index) => data[index * 4 + 3] ?? 0)] as const;
  }));

  return { pictures, widths };
}, { looks: glyphs, sample: SAMPLE, size: SHEET_SIZE });

await browser.close();

const tables = [0, 1].map(table => Array.from({ length: SLOT_COUNT }, (_, slot) => drawn.widths[table]?.[slot] ?? 16));
const sheets = Object.fromEntries(drawn.pictures.map(([sheet, alpha]) => [sheet satisfies string as TFontSheet, deflateSync(Uint8Array.from(alpha), { level: 9 }).toString("base64")]));

writeFileSync(new URL("../src/data/letters.json", import.meta.url), `${JSON.stringify({ size: SHEET_SIZE, tables, sheets }, null, 2)}\n`);
process.stdout.write(`${Object.entries(sheets).map(([sheet, text]) => `${sheet}: ${text.length}`).join(", ")}\n`);
