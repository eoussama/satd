import { createDocument, createTextDraw, settleColors } from "@satd/model";
import { printSheet } from "@satd/dsl";
import { it } from "vitest";
import { follow, regild, SHOP } from "../../test/palettes.ts";
import { readSheet } from "./reading.helper.ts";
import { toDocument } from "./document.helper.ts";
import { writeSteps } from "./writing.helper.ts";

it("times", () => {
  const textdraws = Array.from({ length: 2304 }, (_, i) => createTextDraw({ id: `t${i}`, name: `t${i}`, text: `Item ${i}`, position: { x: (i % 48) * 13, y: Math.floor(i / 48) * 9 }, letterSize: { x: 0.1, y: 0.5 }, color: 0xF2C14EFF, named: { color: follow("gold") } }));
  const before = createDocument({ name: "Shop", palettes: [SHOP], textdraws });
  const reading = readSheet(`// Mine\n${printSheet(before)}`);
  const [said] = toDocument(reading, "Shop", null, before.palettes);
  const after = settleColors(before, { ...before, palettes: [regild(0x112233FF)] });
  for (const from of [before, said, before]) {
    const t = performance.now();
    const steps = writeSteps(reading, from, after, reading);
    let n = 0; let step = steps.next();
    const first = performance.now() - t;
    while (step.done !== true) { n++; step = steps.next(); }
    console.log("first", first.toFixed(0), "steps", n, "total", (performance.now() - t).toFixed(0), "changes", step.value.changes.length, step.value.reprinted);
  }
});
