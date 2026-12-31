import { createDocument, createTextDraw } from "@satd/model";
import { wait } from "@eoussama/core";
import { it } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { follow, keepPalettes, regild, SHOP } from "../../test/palettes.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { dragPalette } from "../palette/change.helper.ts";
import { watchPalettes } from "../palette/watch.helper.ts";
import { typeSheet, watchSheet } from "./sync.helper.ts";

it("times", async () => {
  await PALETTES_PART.load();
  keepPalettes(SHOP);
  const textdraws = Array.from({ length: 2304 }, (_, i) => createTextDraw({ id: `t${i}`, name: `t${i}`, text: `Item ${i}`, position: { x: (i % 48) * 13, y: Math.floor(i / 48) * 9 }, letterSize: { x: 0.1, y: 0.5 }, color: 0xF2C14EFF, named: { color: follow("gold") } }));
  useDocumentStore.getState().open(createDocument({ name: "Shop", palettes: [SHOP], textdraws }));
  useSettingsStore.getState().togglePanel(EPanel.SHEET);
  const stops = [watchPalettes(), watchSheet()];
  await wait(1000);
  if (process.env.TYPED) {
    const { source } = useSheetStore.getState().said!.reading;
    typeSheet(`// Mine\n${source}`, { start: 0, end: 0, text: "// Mine\n" }, { key: null, joins: false, from: 8, to: 8 });
    await wait(1500);
  }
  const drag = dragPalette("shop", "Change gold")!;
  for (let i = 0; i < 20; i++) {
    const t = performance.now();
    drag.move(() => regild(0x11223300 + i * 256 + 255));
    console.log("move", (performance.now() - t).toFixed(1));
    await wait(30);
  }
  console.log("END");
  const t = performance.now();
  drag.end(true);
  console.log("end", (performance.now() - t).toFixed(0));
  await wait(2500);
  console.log(useSheetStore.getState().said?.document === useDocumentStore.getState().history.present.state, useSheetStore.getState().said?.reading.source.slice(0, 80));
  stops.forEach(s => s());
}, 60000);
