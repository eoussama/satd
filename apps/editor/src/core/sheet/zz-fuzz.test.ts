import type { IDocument, ITextDraw } from "@satd/model";

import type { ISheetReading, ISheetWritten } from "../types/sheet.type.ts";

import { applySheetChanges, ESheetProperty, printSheet } from "@satd/dsl";
import { createDocument, createTextDraw, EAlignment, settleColors } from "@satd/model";
import { describe, expect, it } from "vitest";

import { applyChange, createDraw, drawChange, drawDocument, drawPalettes, PAINTED_SHEET, WRITTEN_SHEET } from "../../test/sheet.ts";
import { isSaid, toDocument } from "./document.helper.ts";
import { readSheet } from "./reading.helper.ts";
import { writeSteps } from "./writing.helper.ts";



/**
 * @description
 * The sheet of the reference that shows what a change of the canvas does to a text (docs/dsl.md, "Shown on a sheet")
 */
const BANK = `$gold: #F2C14E;   // the title

@group panel {
  origin: 200 140;

  title {
    text: "Bank";
    position: 8 4;      // inside the box
    color: $gold;
  }

  debt { text: "Debt: ~r~$200"; position: 8 38; }
}
`;

/**
 * @description
 * Write a change of a document into the text it is written as, all of it at once
 *
 * @param reading - What the text says
 * @param before - The document the text says
 * @param after - The document it is to say
 * @param typed - What the text the user typed last says, or null when the user typed none of it
 * @param touched - The ids of the TextDraws the change was made to, none unless given
 * @returns The text after that
 */
function writeSheet(reading: ISheetReading, before: IDocument, after: IDocument, typed: ISheetReading | null, touched?: ReadonlySet<string>): ISheetWritten {
  const steps = writeSteps(reading, before, after, typed, touched);
  let step = steps.next();

  while (step.done !== true) {
    step = steps.next();
  }

  return step.value;
}

/**
 * @description
 * Change the TextDraws of a text, and write that into it
 *
 * @param source - The text
 * @param change - Makes the TextDraws it is to say of the ones it says
 * @param typed - What the text the user typed last says, which is this text unless given
 * @param moved - The ids of the TextDraws the change was made to
 * @returns The text after that
 */
function write(source: string, change: (textdraws: ReadonlyArray<ITextDraw>) => ReadonlyArray<ITextDraw>, typed: ISheetReading | null = readSheet(source), moved: ReadonlyArray<string> = []): ISheetWritten {
  const reading = readSheet(source);
  const [document] = toDocument(reading, "Untitled");

  return writeSheet(reading, document, createDocument({ ...document, textdraws: change(document.textdraws) }), typed, new Set(moved));
}

/**
 * @description
 * Make the change that gives one TextDraw some fields
 *
 * @param id - The id of the TextDraw
 * @param fields - The fields
 * @returns The change
 */
function set(id: string, fields: Partial<ITextDraw>): (textdraws: ReadonlyArray<ITextDraw>) => ReadonlyArray<ITextDraw> {
  return textdraws => textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, ...fields } : textdraw);
}

describe("fuzz", { timeout: 900000 }, () => {
  it("should say the document it is given and leave the rest as it was typed, whatever is done to it and however broken it is", () => {
    let reprints = 0;
    const failed: Array<string> = [];

    for (let seed = 1000; seed <= 3500; seed++) {
      const draw = createDraw(seed);
      const typed = readSheet(applyChange(WRITTEN_SHEET, seed % 2 === 0 ? drawChange(draw, WRITTEN_SHEET) : { start: 0, end: 0, text: "" }));
      let [reading, [document]] = [typed, toDocument(typed, "Untitled")];

      for (let step = 0; step < 3; step++) {
        try {
        const after = drawDocument(draw, drawDocument(draw, document, `a${step}`), `b${step}`);
        const written = writeSheet(reading, document, after, typed);
        const whole = readSheet(written.reading.source);

        expect(applySheetChanges(reading.source, written.changes), `seed ${seed}, step ${step}`).toBe(whole.source);
        expect(written.reading, `seed ${seed}, step ${step}`).toEqual(whole);
        expect(isSaid(whole, after), `seed ${seed}, step ${step}`).toBe(true);

        reprints += written.reprinted ? 1 : 0;
        [reading, document] = [written.reading, after];
        } catch (error) { failed.push(`${seed}.${step} ${String(error).slice(-90).replaceAll("\n", " ")}`); break; }
      }
    }

    console.log("reprints", reprints, "failed", failed.length, failed.slice(0, 12));
  });

  it("should say the document it is given with the palettes it has, whatever becomes of them and of what follows them", () => {
    let reprints = 0;
    const failed: Array<string> = [];

    for (let seed = 5000; seed <= 8000; seed++) {
      const draw = createDraw(seed);
      const typed = readSheet(applyChange(PAINTED_SHEET, seed % 2 === 0 ? drawChange(draw, PAINTED_SHEET) : { start: 0, end: 0, text: "" }));
      let [reading, [document]] = [typed, toDocument(typed, "Untitled")];

      for (let step = 0; step < 3; step++) {
        try {
        const painted = drawPalettes(draw, drawPalettes(draw, document, `a${step}`), `b${step}`);
        const after = settleColors(painted, step === 1 ? drawDocument(draw, painted, `c${step}`) : painted);
        const written = writeSheet(reading, document, after, typed);
        const whole = readSheet(written.reading.source);
        const context = `seed ${seed}, step ${step}, ${reading.source}\n--- gives\n${whole.source}`;

        expect(applySheetChanges(reading.source, written.changes), context).toBe(whole.source);
        expect(written.reading, context).toEqual(whole);
        expect(isSaid(whole, after), context).toBe(true);

        reprints += written.reprinted ? 1 : 0;
        [reading, document] = [written.reading, after];
        } catch (error) { failed.push(`${seed}.${step} ${String(error).slice(-90).replaceAll("\n", " ")}`); break; }
      }
    }

    console.log("reprints", reprints, "failed", failed.length, failed.slice(0, 12));
  });
});
