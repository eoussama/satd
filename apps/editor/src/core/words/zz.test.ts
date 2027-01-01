/* eslint-disable */
import { createTextDraw } from "@satd/model";
import { findShade, listLetterColors, isSameShade, toShadeColor } from "@satd/layout";
import { it, expect } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { giveWordColor, readWordColors } from "./color.helper.ts";
import { WORD_DOTS, STRAY_NOTE } from "../consts/words.const.ts";
let s = 77; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let m = Math.imul(s ^ (s >>> 15), s | 1); m ^= m + Math.imul(m ^ (m >>> 7), m | 61); return ((m ^ (m >>> 14)) >>> 0) / 2 ** 32; };
const pick = (a: any) => a[Math.floor(rnd() * a.length)];
const put = (list: any[]) => useDocumentStore.getState().change("x", d => ({ ...d, textdraws: list }));
it("buffer", () => {
  const out: string[] = [];
  for (let n = 1; n < 60; n++) {
    const A = createTextDraw({ id: "a", name: "a", text: "a".repeat(n), position: { x: 20, y: 20 }, textSize: { x: 1280, y: 0 } }), B = createTextDraw({ id: "b", name: "b", text: "~h~a~n~b", color: 0x505050FF, position: { x: 20, y: 100 }, textSize: { x: 1280, y: 0 }, outline: 1, shadow: 0 } as any);
    put([A, B]); const w = readWordColors(B, [7, 8]); const c = listLetterColors(B, readScreenLayout().data, readScreenLayout().screen); const L: any = readScreenLayout().layouts.get("b"); out.push(`${n}: ${c?.[7]?.toString(16)} ${L.prints.filter((p: any) => p.kind === 2 || true).at(-1).glyphs[0]?.color.toString(16)}`);
  }
  console.log(out.join("\n"));
});
it("what the note says", { timeout: 600000 }, () => {
  const W = ["word", "Hello", "a", "longerword", "shop", "$500", "I", "now", "wanted"]; const P = [...W, ...W, " ", " ", " ", " ", " ", " ", " ", " ", " ", " ", "~n~", "~r~", "~h~", "~g~~h~", "~b~~h~~h~", "~w~", "~u~", "~k~~PED_JUMPING~"];
  const t: any = {}; const ex: any = {}; const note = (k: string, l: string) => { t[k] = (t[k] ?? 0) + 1; (ex[k] ??= []).length < 6 && ex[k].push(l); };
  const at = (text: string) => { const o: number[] = []; for (let i = 0; i < text.length; i++) { const m = /^(~k~~[A-Z_]+~|~[^~]*~)/.exec(text.slice(i)); if (m) { i += m[0].length - 1; continue; } if (text[i] !== " ") o.push(i); } return o; };
  const colors = (td: any) => { const r = readScreenLayout(); const L: any = r.layouts.get(td.id); return L.prints.filter((p: any) => p.offset === undefined ? true : true).length, listLetterColors(td, r.data, r.screen, L.lines[0]?.buffer); };
  const N = Number(process.env.N ?? 1500);
  for (let n = 0; n < N; n++) {
    const text = (Array.from({ length: 3 + Math.floor(rnd() * 16) }, () => pick(P)).join("").trim()) || "a"; const own = pick([0xE1E1E1FF, 0xE1E1E1FF, 0xFFFFFFFF, 0xF2C14EFF, 0x4A90E2FF, 0xFF252BFF, 0x519C42FF]);
    const before = createTextDraw({ id: "a", name: "a", text: "a".repeat(1 + Math.floor(rnd() * 40)), position: { x: 20, y: 20 }, textSize: { x: 1280, y: 0 } });
    const td = createTextDraw({ id: "b", name: "b", text, position: { x: 50, y: 100 }, letterSize: { x: 0.3, y: 1.2 }, textSize: { x: 50 + pick([80, 150, 300, 560]), y: 0 }, color: own, outline: pick([0, 0, 1]), shadow: pick([0, 2]) } as any);
    const ws = [...text.matchAll(/~k~~[A-Z_]+~|~[^~]*~|[^\s~]+/g)].filter(m => m[0][0] !== "~"); if (!ws.length) continue; const i = Math.floor(rnd() * ws.length), j = Math.min(ws.length - 1, i + Math.floor(rnd() * 3)); const part: any = [ws[i]!.index!, ws[j]!.index! + ws[j]![0].length];
    put([before, td]); const shown = readWordColors(td, part); if (!shown) { note("nothing", text); continue; } const c0 = colors(td)!; const l0 = at(text);
    for (const dot of WORD_DOTS) {
      if (dot === "own" && !shown.hasOwn) continue; put([before, td]); const g = giveWordColor(td, part, dot); note("presses", ""); if (g.text === null) { note("refused: " + g.said, text); if (g.text !== null) note("X", ""); continue; }
      if (g.text === text && dot !== shown.on) note("A PRESS THAT DOES NOTHING", `${text} [${text.slice(...(part as [number, number]))}] ${dot} on ${shown.on}`);
      const td2 = { ...td, text: g.text }; put([before, td2]); const c1 = colors(td2)!; const l1 = at(g.text); if (l0.length !== l1.length) { note("LETTERS", `${text} > ${g.text}`); continue; }
      const changed = l0.some((p, k) => !(p >= part[0] && p < part[1]) && c0[p] != null && c1[l1[k]!] != null && !isSameShade(c0[p]!, c1[l1[k]!]!)); if (changed && shown.note === null) note("SILENT", `own ${own.toString(16)} ${text} [${text.slice(...(part as [number, number]))}] ${dot} > ${g.text}`); if (changed) note("told", ""); if (!changed && shown.note === STRAY_NOTE) note("stray note, this dot not", "");
      const again = readWordColors(td2, [g.start, g.end]); if (again?.on !== dot) note("NOT ON", `own ${own.toString(16)} w ${td.textSize.x} o ${td.outline} ${text} [${text.slice(...(part as [number, number]))}] ${dot} > ${g.text} on ${again?.on}`);
    }
  }
  console.log(t); for (const k of Object.keys(ex)) if (/^[A-Z]{2}|^A P/.test(k)) console.log("## " + k + "\n   " + ex[k].join("\n   "));
});
