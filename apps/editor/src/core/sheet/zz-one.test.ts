import { appendFileSync } from "node:fs";
import type { IDocument } from "@satd/model";
import type { ISheetReading, ISheetWritten } from "../types/sheet.type.ts";
import { applySheetChanges } from "@satd/dsl";
import { expect, it } from "vitest";
import { applyChange, createDraw, drawChange, drawDocument, WRITTEN_SHEET } from "../../test/sheet.ts";
import { isSaid, toDocument } from "./document.helper.ts";
import { readSheet } from "./reading.helper.ts";
import { writeSteps } from "./writing.helper.ts";

function writeSheet(reading: ISheetReading, before: IDocument, after: IDocument, typed: ISheetReading | null): ISheetWritten {
  const steps = writeSteps(reading, before, after, typed);
  let step = steps.next();
  while (step.done !== true) step = steps.next();
  return step.value;
}

function say(...parts: ReadonlyArray<unknown>): void { appendFileSync(process.env.OUT ?? "/dev/null", `${parts.join(" ")}\n`); }

it("one", { timeout: 900000 }, async () => {
  for (const seed of (process.env.SEEDS ?? "1468").split(",").map(Number)) {
    const draw = createDraw(seed);
    const typed = readSheet(applyChange(WRITTEN_SHEET, seed % 2 === 0 ? drawChange(draw, WRITTEN_SHEET) : { start: 0, end: 0, text: "" }));
    let [reading, [document]] = [typed, toDocument(typed, "Untitled")] as [ISheetReading, readonly [IDocument, unknown]];
    for (let step = 0; step < 3; step++) {
      const after = drawDocument(draw, drawDocument(draw, document, `a${step}`), `b${step}`);
      const written = writeSheet(reading, document, after, typed);
      const whole = readSheet(written.reading.source);
      let isRead = true; let why = ""; try { expect(written.reading).toEqual(whole); } catch (error) { isRead = false; why = (error as Error & { diff?: string }).message; const e = error as { actual?: unknown; expected?: unknown }; void e; }
      const said = isSaid(whole, after);
      const applied = applySheetChanges(reading.source, written.changes) === whole.source;
      if (!isRead || !said || !applied) {
        say(`#### seed ${seed} step ${step}: read ${isRead}, said ${said}, applied ${applied}, reprinted ${written.reprinted}`);
        say(why); { const { arrangeSheet, parseSheet, printSheet } = await import("@satd/dsl"); void arrangeSheet; const whole2 = readSheet(whole.source); say("GROUPS OF TEXT", JSON.stringify(whole2.rules.map(r => [r.id, r.group])), JSON.stringify(whole2.groups.map(g => [g.id, g.closed, g.start, g.end])), JSON.stringify(whole2.faults)); say("WRITTEN", JSON.stringify(written.reading.rules.map(r => [r.id, r.group])), JSON.stringify(written.reading.groups.map(g => [g.id, g.closed, g.start, g.end]))); say("TD", JSON.stringify(whole2.textdraws.map(t => [t.id, t.group])), "\nWR", JSON.stringify(written.reading.textdraws.map(t => [t.id, t.group]))); void parseSheet; void printSheet; say("BEFORE FAULTS", JSON.stringify(reading.faults)); say("CHANGES", JSON.stringify(written.changes)); }
        say("---- BEFORE\n" + reading.source + "\n---- AFTER\n" + whole.source);
        say("groups", JSON.stringify(document.groups), "->", JSON.stringify(after.groups), "\n", JSON.stringify(document.textdraws.map(t => [t.id, t.group])), "\n->", JSON.stringify(after.textdraws.map(t => [t.id, t.group])));
        for (const key of Object.keys(whole) as Array<keyof ISheetReading>) if (JSON.stringify(whole[key]) !== JSON.stringify(written.reading[key])) say(key, "\n written", JSON.stringify(written.reading[key]).slice(0, 1500), "\n whole  ", JSON.stringify(whole[key]).slice(0, 1500));
        break;
      }
      [reading, document] = [written.reading, after];
    }
  }
});
