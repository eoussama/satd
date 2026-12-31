/* eslint-disable */
import type { IDocument, INamedColor, IPalette } from "@satd/model";
import type { IKnownPrefab } from "../types/prefab.type.ts";
import { createDocument, createTextDraw, dropLooseColors, EColorField, isSamePalette, listNamed, readUsedPalettes, withNamedColor } from "@satd/model";
import { createCopyContent } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { makePrefab } from "../../test/prefabs.ts";
import { openTabs } from "../../test/tabs.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { listNewer } from "../prefab/follow.helper.ts";
import { toPrefabProject, watchLibrary } from "../prefab/library.helper.ts";
import { readPrefabs } from "../prefab/own.helper.ts";
import { hasUnkeptChanges, keepProject, keepProjects, watchProject } from "../project/autosave.helper.ts";
import { switchProject } from "../project/manage.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readProject, writeProject } from "../storage/projects.helper.ts";
import { closeTab } from "../tabs/closing.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { addPalette, changePalette, dragPalette, sharePalette, takeSharedPalettes } from "./change.helper.ts";
import { watchPalettes } from "./watch.helper.ts";
import { getLostColors } from "./lost.helper.ts";
const dbg = (what: string) => { if (process.env.DBG) console.log(what, useProjectStore.getState().id, [N("one")].map(id => { const w = findWork(id); const d = w?.document.history.present.state; return d ? JSON.stringify([w!.document.history.past.length, d.palettes.map(p => p.id), [...readUsedPalettes(d)], w!.document.history.present.label, getLostColors(d).map(l => l.holder + l.field + l.named.palette + l.named.color).join()]) : null; }).join("|"), "\n      known", [N("p1"), N("p2")].map(id => { const d = readPrefabs().get(id)?.document; return d ? JSON.stringify([d.palettes.map(p => p.id + ":" + p.name + p.colors.map(c => c.id + c.color)), d.textdraws.map(t => t.named?.color?.color ?? 0)]) : "-"; }).join(" "), findWork(N("p1")) !== null, findWork(N("p2")) !== null, "browser", usePaletteStore.getState().palettes.map(p => p.id + ":" + p.name + p.colors.map(c => c.id + c.color)).join(" ")); };

const FIELDS = Object.values(EColorField);
const COLORS = [0x01010101, 0x020202FF, 0x030303FF, 0x04040480, 0xF2C14EFF];
const SEEDS = Number(process.env.SEEDS ?? 40), FROM = Number(process.env.FROM ?? 0), ROUNDS = Number(process.env.ROUNDS ?? 14);
const OPS = (process.env.OPS ?? "open,close,go,edit,unread,none").split(",");
let stops: Array<() => void> = [];
const rng = (seed: number) => { let s = seed * 7919 + 17; return (n: number) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); }; };
const present = () => useDocumentStore.getState().history.present.state;
const flush = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setTimeout(r, 0)); };
const look = (d: IDocument | undefined) => d === undefined ? null : ({ palettes: [...d.palettes].sort((a, b) => a.id < b.id ? -1 : 1), colors: d.textdraws.map(t => [t.id, ...FIELDS.map(f => [t[f], t.named?.[f] ?? null]), (t.own ?? []).filter(o => (FIELDS as string[]).includes(o))]) });
let at = 0; const N = (id: string) => id + "s" + at;
async function world() {
  const docs: Record<string, any> = {};
  for (const id of [N("one"), N("two"), N("three"), N("p1"), N("p2")]) {
    const work = findWork(id);
    if (work !== null) docs[id] = look(work.document.history.present.state);
    else docs[id] = look((await readProject(id))[1]?.project.document);
  }
  return docs;
}
describe("world", () => {
  it("one undo takes it back everywhere", { timeout: 600000 }, async () => {
    const seen: Record<string, number> = {}; const bad: string[] = [];
    for (let seed = FROM; seed < FROM + SEEDS && bad.length < 5; seed++) {
      at = seed; const below = rng(seed); const pick = <T,>(l: ReadonlyArray<T>): T => l[below(l.length)]!;
      Object.defineProperty(navigator, "locks", { value: new FakeLocks(), configurable: true });
      vi.stubGlobal("indexedDB", createFakeIndexedDb().factory); localStorage.clear(); sessionStorage.clear();
      for (const s of [useDocumentStore, usePaletteStore, useProjectStore, useTabsStore, usePrefabStore] as any[]) s.setState(s.getInitialState(), true);
      const P = (id: string): IPalette => ({ id, name: id.toUpperCase(), colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }, { id: "ink", name: "ink", color: 0x10141FFF }] });
      usePaletteStore.getState().put("a", P("a")); usePaletteStore.getState().put("b", P("b"));
      await openTabs(N("one"), N("two"), N("three"));
      for (const id of [N("two"), N("three"), N("one")]) await goToTab(id);
      stops = [watchProject(0), watchLibrary(), watchPalettes()];
      const plain = makePrefab(N("p1")), second = makePrefab(N("p2"), "Card");
      const gild = (p: IKnownPrefab, palette: string): IKnownPrefab => ({ ...p, document: { ...p.document, palettes: [P(palette)], textdraws: p.document.textdraws.map(t => t.id === "label" ? { ...t, color: 0xF2C14EFF, named: { color: { palette, color: "gold" } } } : t) } });
      for (const p of [gild(plain, "a"), gild(second, "b")]) { const [, summary] = await writeProject(p.id, toPrefabProject(p), Date.now()); useProjectStore.getState().keep(summary!, null); }
      await flush();
      const list = () => usePaletteStore.getState().palettes;
      const edit = () => {
        const { change } = useDocumentStore.getState(); const kind = below(6); const d = present(); queueMicrotask(() => dbg("edit " + kind));
        if (kind === 0) { const p = [...readPrefabs().values()][below(2)]!; const c = createCopyContent(p); change("Put", x => insertTextDraws(x, c.textdraws, c.groups, null, c.palettes)[0]); return; }
        const t = pick(d.textdraws); if (!t) return; const f = pick(FIELDS);
        if (kind < 4 && list().length > 0) { const p = pick([...d.palettes, ...list()]); const c = p.colors.length ? pick(p.colors) : null; if (c) { const named: INamedColor = { palette: p.id, color: c.id, ...(below(3) === 0 ? { alpha: 100 } : {}) }; change("Link", x => ({ ...x, textdraws: x.textdraws.map(o => o === t ? withNamedColor(o, f, named) : o) })); } }
        else if (kind === 4) change("Paint", x => ({ ...x, textdraws: x.textdraws.map(o => o === t ? { ...o, [f]: pick(COLORS) } : o) }));
        else change("Let go", x => ({ ...x, textdraws: x.textdraws.map(o => o === t ? withNamedColor(o, f, undefined) : o) }));
      };
      const log: string[] = [];
      for (let i = 0; i < 8; i++) { await goToTab(pick([N("one"), N("two"), N("three")])); edit(); }
      await flush();
      for (let round = 0; round < ROUNDS; round++) {
        for (let i = 0; i < below(4); i++) { await goToTab(pick(useTabsStore.getState().tabs.map(t => t.id))); edit(); }
        await flush(); await keepProjects(); await flush();
        const on = useProjectStore.getState().id;
        const before = await world(); const shared = structuredClone(list());
        const palettes = list(); const p = pick([...palettes, ...present().palettes]); const op = pick(["recolor", "recolor", "drop", "delete", "rename", "add", "grow", "share", "take", "drag"]); const color = pick(COLORS);
        const recolor = (x: IPalette): IPalette => ({ ...x, colors: x.colors.map((c, i) => i === 0 ? { ...c, color } : c) });
        const { state } = useDocumentStore.getState().history.present;
        if (op === "add") { if (palettes.length > 3) continue; addPalette({ ...P(`n${seed}x${round}`) }); }
        else if (!p) continue;
        else if (op === "recolor") changePalette(p.id, recolor);
        else if (op === "drop") changePalette(p.id, x => ({ ...x, colors: x.colors.slice(1) }));
        else if (op === "delete") changePalette(p.id, () => null);
        else if (op === "rename") changePalette(p.id, x => ({ ...x, name: `R${round}` }));
        else if (op === "grow") changePalette(p.id, x => x.colors.length > 4 ? x : ({ ...x, colors: [...x.colors, { id: `c${round}`, name: `c${round}`, color }] }));
        else if (op === "share") sharePalette(p.id);
        else if (op === "take") takeSharedPalettes();
        else { const drag = dragPalette(p.id, "Drag"); drag?.move(x => ({ ...x, colors: [] })); drag?.move(recolor); drag?.end(below(3) > 0); }
        if (present() === state) continue;
        seen[op] = (seen[op] ?? 0) + 1;
        await flush();
        const after = await world(); const shared2 = structuredClone(list());
        const where = `seed ${seed} round ${round} ${op} ${p?.id} on ${on}`;
        // what had a palette as the browser had it, has it as the browser has it now
        for (const id of Object.keys(before)) for (const own of before[id].palettes as IPalette[]) {
          const was = shared.find(x => x.id === own.id), is = shared2.find(x => x.id === own.id), now = (after[id].palettes as IPalette[]).find(x => x.id === own.id);
          if (isSamePalette(own, was) && now !== undefined && !isSamePalette(now, is)) bad.push(`${where}: ${id} did not follow ${own.id}`);
        }
        dbg("after " + where); const act = pick(OPS); let edited: string | null = null; let skip = new Set<string>();
        log.push(`${where} then ${act}`);
        if (act === "open") await switchProject(pick([N("p1"), N("p2")]));
        if (act === "close") { const open = useTabsStore.getState().tabs.filter(t => t.id.startsWith("p") && t.id !== on); if (open.length > 0) await closeTab(pick(open).id); }
        if (act === "go") await goToTab(pick([N("one"), N("two"), N("three")]));
        if (act === "unread") { const others = useTabsStore.getState().tabs.filter(t => t.id !== useProjectStore.getState().id && t.id !== on && t.work !== null); if (others.length) { const { id } = pick(others); await keepProject(id); useTabsStore.getState().change(id, { work: null }); } }
        if (act === "edit") { const to = pick([N("one"), N("two"), N("three")].filter(id => id !== on)); await goToTab(to); useDocumentStore.getState().change("Text", x => ({ ...x, textdraws: x.textdraws.map(t => ({ ...t, text: "z" })) })); }
        await flush();
        await goToTab(on);
        useDocumentStore.getState().undo();
        await flush(); await keepProjects(); await flush();
        for (const tab of useTabsStore.getState().tabs) if (tab.work === null && tab.id !== on) { await goToTab(tab.id); await flush(); }
        await goToTab(on);
        dbg("undone"); const back = await world();
        if (JSON.stringify(list()) !== JSON.stringify(shared)) bad.push(`${where}, ${act}: the browser is not back`);
        for (const id of Object.keys(before)) if (!skip.has(id) && JSON.stringify(back[id]) !== JSON.stringify(before[id])) bad.push(`${where}, ${act}: ${id} is not back\n   was ${JSON.stringify(before[id])}\n   mid ${JSON.stringify(after[id])}\n   is  ${JSON.stringify(back[id])}`);
        if (below(2) === 0) {
          useDocumentStore.getState().redo(); await flush(); await keepProjects(); await flush();
          const again = await world();
          for (const id of Object.keys(before)) if (JSON.stringify(again[id]) !== JSON.stringify(after[id])) bad.push(`${where}, ${act}: ${id} is not done again\n   was ${JSON.stringify(after[id])}\n   is  ${JSON.stringify(again[id])}`);
          if (JSON.stringify(list()) !== JSON.stringify(shared2)) bad.push(`${where}, ${act}: the browser is not done again`);
        }
        for (const { id } of useTabsStore.getState().tabs) { const h = findWork(id)?.document.history; if (h) for (const e of [...h.past, h.present, ...h.future]) if (dropLooseColors(e.state) !== e.state) bad.push(`${where}: loose in ${id}`); }
        for (const id of [N("p1"), N("p2")]) if (readPrefabs().get(id)?.version !== 1000 && !useTabsStore.getState().tabs.some(t => t.id === id)) seen.versions = (seen.versions ?? 0) + 1;
        if (bad.length) { bad.push(log.slice(-4).join("\n")); break; }
      }
      stops.forEach(s => s()); await flush(); await keepProjects(); closeDatabase(); vi.unstubAllGlobals();
    }
    console.log(seen);
    expect(bad.join("\n")).toBe("");
  });
});
