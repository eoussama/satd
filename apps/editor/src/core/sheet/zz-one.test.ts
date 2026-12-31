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

let total = 0; let reprinted = 0; let wrong = 0;
it("one", { timeout: 900000 }, async () => {
  for (const seed of (process.env.SEEDS ?? "1468").split(",").map(Number)) {
    const draw = createDraw(seed);
    const hurt = (text: string): string => { if (process.env.HURT === undefined) return text; let t = text; for (let n = 1 + draw.below(2); n > 0; n--) { if (process.env.HURT === "extra" || draw.below(2) === 0) { const lines = [...t.matchAll(/\n/g)].map(m => m.index); const at = draw.below(3) === 0 ? draw.below(t.length) : (lines[draw.below(lines.length)] ?? 0) + 1; t = `${t.slice(0, at)}${draw.pick(["}", "}\n", " } ", "}\n}\n"])}${t.slice(at)}`; } else { const braces = [...t.matchAll(/\}/g)].map(m => m.index); const at = braces[draw.below(braces.length)] ?? 0; t = t.slice(0, at) + t.slice(at + 1); } } return t; };
    const typed = readSheet(hurt(applyChange(WRITTEN_SHEET, seed % 2 === 0 ? drawChange(draw, WRITTEN_SHEET) : { start: 0, end: 0, text: "" })));
    // eslint-disable-next-line
    let [reading, [document]] = [typed, toDocument(typed, "Untitled")] as [ISheetReading, readonly [IDocument, unknown]];
    for (let step = 0; step < 3; step++) {
      const after = drawDocument(draw, drawDocument(draw, document, `a${step}`), `b${step}`);
      const written = writeSheet(reading, document, after, typed);
      const whole = readSheet(written.reading.source);
      total++; if (written.reprinted) { reprinted++; if (process.env.SHOW !== undefined && reprinted < 5) say(`REPRINTED seed ${seed} step ${step}\n${reading.source}\n groups`, JSON.stringify(document.groups), "->", JSON.stringify(after.groups), "\n", JSON.stringify(after.textdraws.map(t => [t.id, t.group]))); }
      let isRead = true; let why = ""; try { expect(written.reading).toEqual(whole); } catch (error) { isRead = false; why = (error as Error & { diff?: string }).message; const e = error as { actual?: unknown; expected?: unknown }; void e; }
      const said = isSaid(whole, after);
      const applied = applySheetChanges(reading.source, written.changes) === whole.source;
      if (!isRead || !said || !applied) {
        wrong++; if (process.env.SHOW !== undefined || (process.env.SEEDS ?? "1468").length < 10) say(`#### seed ${seed} step ${step}: read ${isRead}, said ${said}, applied ${applied}, reprinted ${written.reprinted}`);
        say(why); { const { arrangeSheet, parseSheet, printSheet } = await import("@satd/dsl"); void arrangeSheet; const whole2 = readSheet(whole.source); say("GROUPS OF TEXT", JSON.stringify(whole2.rules.map(r => [r.id, r.group])), JSON.stringify(whole2.groups.map(g => [g.id, g.closed, g.start, g.end])), JSON.stringify(whole2.faults)); say("WRITTEN", JSON.stringify(written.reading.rules.map(r => [r.id, r.group])), JSON.stringify(written.reading.groups.map(g => [g.id, g.closed, g.start, g.end]))); say("TD", JSON.stringify(whole2.textdraws.map(t => [t.id, t.group])), "\nWR", JSON.stringify(written.reading.textdraws.map(t => [t.id, t.group]))); void parseSheet; void printSheet; say("BEFORE FAULTS", JSON.stringify(reading.faults)); say("CHANGES", JSON.stringify(written.changes)); }
        say("---- BEFORE\n" + reading.source + "\n---- AFTER\n" + whole.source);
        say("groups", JSON.stringify(document.groups), "->", JSON.stringify(after.groups), "\n", JSON.stringify(document.textdraws.map(t => [t.id, t.group])), "\n->", JSON.stringify(after.textdraws.map(t => [t.id, t.group])));
        for (const key of Object.keys(whole) as Array<keyof ISheetReading>) if (JSON.stringify(whole[key]) !== JSON.stringify(written.reading[key])) say(key, "\n written", JSON.stringify(written.reading[key]).slice(0, 1500), "\n whole  ", JSON.stringify(whole[key]).slice(0, 1500));
        break;
      }
      [reading, document] = [written.reading, after];
    }
  }
  say(`${process.env.HURT}: ${total} written, ${reprinted} anew, ${wrong} wrong`);
});
