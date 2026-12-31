import { canUndo } from "@satd/history";
import { createDocument, createTextDraw, isColorName } from "@satd/model";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { follow, GILDED, keepPalettes, SHOP } from "../../test/palettes.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { changePalette } from "../palette/change.helper.ts";
import { watchPalettes } from "../palette/watch.helper.ts";
import { findChange } from "./diff.helper.ts";
import { isSaid } from "./document.helper.ts";
import { readSheet } from "./reading.helper.ts";
import { leaveSheet, pickFromSheet, settleSheet, typeSheet, watchSheet } from "./sync.helper.ts";

const shown = (): string => { const { draft, said } = useSheetStore.getState(); return draft?.source ?? said?.reading.source ?? ""; };
const present = () => useDocumentStore.getState().history.present.state;

describe("monkey", { timeout: 900000 }, () => {
  let stops: ReadonlyArray<() => void> = [];
  afterEach(() => { stops.forEach(stop => stop()); vi.useRealTimers(); });
  it("holds", async () => {
    await PALETTES_PART.load();
    vi.useFakeTimers();
    const failed: Array<string> = [];
    useSettingsStore.getState().togglePanel(EPanel.SHEET);
    for (let seed = 1; seed <= 400; seed++) {
      let state = seed * 7919;
      const random = (n: number): number => { state = (state * 1103515245 + 12345) & 0x7FFFFFFF; return Math.floor(state / 0x7FFFFFFF * n) % n; };
      const pick = <T>(all: ReadonlyArray<T>): T => all[random(all.length)]!;
      stops.forEach(stop => stop());
      usePaletteStore.getState().palettes.forEach(({ id }) => usePaletteStore.getState().put(id, null));
      keepPalettes(SHOP);
      useSheetStore.getState().open("@name \"Shop\";\n\n@palette \"Los Santos\" {\n  $gold: #F2C14EFF; // warm\n  $ink: #10141FFF;\n}\n\n$own: $gold;\n// Mine\na {\n  position: 1 2;\n  color: $gold;\n}\n\nb {\n  color: $gold 128;\n  box-color: $ink;\n  background-color: $own;\n}\n");
      useDocumentStore.getState().open(createDocument({ name: "Shop", palettes: [SHOP], textdraws: [
        createTextDraw({ id: "a", name: "a", position: { x: 1, y: 2 }, ...GILDED }),
        createTextDraw({ id: "b", name: "b", color: 0xF2C14E80, boxColor: 0x10141FFF, backgroundColor: 0xF2C14EFF, named: { color: follow("gold", 0x80), boxColor: follow("ink"), backgroundColor: follow("gold") } }),
      ] }));
      stops = [watchPalettes(), watchSheet()];
      const first = present();
      const log: Array<string> = [];
      let caret = 0; let cut = "  $ink: #10141FFF;\n";
      const edit = (start: number, end: number, text: string, joins: boolean): void => {
        const source = shown(); const next = `${source.slice(0, start)}${text}${source.slice(end)}`; const change = findChange(source, next);
        if (change === null) return;
        caret = start + text.length; typeSheet(next, change, { key: null, joins, from: caret, to: caret });
      };
      try {
        for (let step = 0; step < 60; step++) {
          const what = random(14); const source = shown();
          log.push(`${what}`);
          if (what <= 5) { const at = Math.min(caret, source.length); const letter = pick(["a", "r", "0", "F", "$", ";", " ", "}", "{", "\n", "1", "_", ".", ":", "#", "g"]); edit(at, at, letter, /[a-z0-9]/i.test(letter)); }
          else if (what === 6) { if (caret > 0) edit(caret - 1, Math.min(caret, source.length), "", false); }
          else if (what === 7) { const names = [...source.matchAll(/\$\w+/g)]; const name = pick(names.length > 0 ? names : [{ index: 0, 0: "" } as never]); caret = (name.index ?? 0) + name[0].length; pickFromSheet(caret, caret); }
          else if (what === 8) { caret = random(source.length + 1); pickFromSheet(caret, caret); }
          else if (what === 9) { const names = [...source.matchAll(/\$\w+/g)]; if (names.length > 0) { const name = pick(names); edit(name.index, name.index + name[0].length, pick(["$gold", "$ink", "$amber", "$own", "$g"]), false); } }
          else if (what === 10) { const lines = [...source.matchAll(/^.*\n/gm)].filter(([l]) => !l.includes("// Mine")); if (lines.length > 0) { const line = pick(lines); if (random(2) === 0) { cut = line[0]; edit(line.index, line.index + line[0].length, "", false); } else edit(line.index, line.index, cut, false); } }
          else if (what === 11) { if (random(2) === 0) changePalette(pick(present().palettes)?.id ?? "shop", palette => ({ ...palette, colors: palette.colors.map((c, i) => i === 0 ? { ...c, color: random(0x7FFFFFFF) } : c) })); else changePalette(pick(present().palettes)?.id ?? "shop", palette => ({ ...palette, colors: palette.colors.map((c, i) => i === 0 ? { ...c, name: `n${random(5)}x` } : c).filter((c, i, all) => all.findIndex(o => o.name === c.name) === i) })); }
          else if (what === 12) { if (random(3) > 0) useDocumentStore.getState().undo(); else useDocumentStore.getState().redo(); }
          else { useDocumentStore.getState().change("Paint", d => ({ ...d, textdraws: d.textdraws.map((t, i) => i === 0 ? { ...t, color: random(0x7FFFFFFF) } : t) })); }
          vi.advanceTimersByTime(random(3) === 0 ? SHEET_PAUSE * 2 : random(20));
          for (const p of usePaletteStore.getState().palettes) for (const c of p.colors) if (!isColorName(c.name)) throw new Error(`name in the browser: ${c.name}`);
          for (const t of present().textdraws) for (const n of Object.values(t.named ?? {})) if (!present().palettes.some(p => p.id === n.palette && p.colors.some(c => c.id === n.color))) throw new Error("follows nothing");
          if (random(6) === 0) { leaveSheet(); settleSheet(false); vi.advanceTimersByTime(SHEET_PAUSE * 2); if (!isSaid(readSheet(shown()), present())) throw new Error(`unlike at ${step}\n${shown()}\n${JSON.stringify(present().palettes)}\n${JSON.stringify(present().textdraws.map(t => [t.id, t.color.toString(16), t.named]))}`); }
        }
        leaveSheet(); settleSheet(false); vi.advanceTimersByTime(SHEET_PAUSE * 2);
        for (let i = 0; i < 300 && canUndo(useDocumentStore.getState().history); i++) useDocumentStore.getState().undo();
        vi.advanceTimersByTime(1000);
        if (JSON.stringify(present()) !== JSON.stringify(first)) throw new Error(`not undone: ${JSON.stringify(present().palettes)}`);
        if (!isSaid(readSheet(shown()), present())) throw new Error("unlike after undo");
        if (JSON.stringify(usePaletteStore.getState().palettes) !== JSON.stringify([SHOP])) throw new Error(`browser not undone: ${JSON.stringify(usePaletteStore.getState().palettes)}`);
      } catch (error) { failed.push(`${seed} [${log.join(",")}] ${(error as Error).message}`); }
    }
    expect([failed.length, ...failed.slice(0, 5)]).toEqual([0]);
  });
});
