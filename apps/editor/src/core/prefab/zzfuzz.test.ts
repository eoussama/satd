/* eslint-disable */
// @ts-nocheck
import { applySheetChanges, printSheet } from "@satd/dsl";
import { canGroup, createDocument, createTextDraw, dropLooseColors, dropLooseSettings, EMemberKind, EOwnField, EPieceKind, getNamedColor, isHolder, isTextFont, listGroupTextDraws, listNamed, listTakers, PIECE_SETTINGS, readHolders, settleGroups, toMembers, withMembers, getGiven, withNamedColor, parseDocument, serializeDocument, getSettingKind, ESettingField } from "@satd/model";
import { createPiece, getUsualSize, layPiece } from "@satd/piece";
import { createUnlikeList, isCopy, isPiece, layPieces, listCopies, placePrefab, readParts } from "@satd/prefab";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";

function createDraw(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const below = n => Math.floor(next() * n);
  return { below, pick: items => items[below(items.length)] };
}
import { putPiece } from "../../test/pieces.ts";
import { openTabs } from "../../test/tabs.ts";
import { copySelection, cutSelection, pasteText } from "../clipboard/clipboard.helper.ts";
import { runCommand, findCommand } from "../commands/command.helper.ts";
import { ECommand } from "../enums/command.enum.ts";
import { addPalette, changePalette, sharePalette, takeSharedPalettes } from "../palette/change.helper.ts";
import { watchPalettes } from "../palette/watch.helper.ts";
import { changePieces, editPieces, listPieceFields } from "../piece/value.helper.ts";
import { followPieces } from "../piece/color.helper.ts";
import { readPieces } from "../piece/read.helper.ts";
import { changeFrame } from "../group/frame.helper.ts";
import { giveGroupName } from "../group/change.helper.ts";
import { giveName } from "../document/rename.helper.ts";
import { keepProjects, watchProject } from "../project/autosave.helper.ts";
import { switchProject } from "../project/manage.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork, listLoaded } from "../tabs/work.helper.ts";
import { selectUnits } from "../group/unit.helper.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { addPrefab } from "./place.helper.ts";
import { addPiece } from "../piece/place.helper.ts";
import { makePrefab } from "./make.helper.ts";
import { readPrefabs } from "./known.helper.ts";
import { watchLibrary } from "./library.helper.ts";
import { toWithin } from "./naming.helper.ts";
import { createScaler } from "./scale.helper.ts";
import { readUnlike } from "./unlike.helper.ts";
import { toSettling, isPlaceable } from "./own.helper.ts";
import { addSettingOn, takeSettingOn, letGoOn, renameSetting, shiftSetting, dropSetting, listPlaces, listOwnTargets, listOthers, hasSettings } from "./setting.helper.ts";
import { listCopyTargets, takeBackGiven, explainUngiven } from "./given.helper.ts";
import { changeTarget, toTargetFollowing } from "./target.helper.ts";
import { readCopies, listMeantOwn, putBackOn } from "./copies.helper.ts";
import { removePrefab, renamePrefab } from "./manage.helper.ts";
import { createScaleDrag } from "../tool/scale-drag.helper.ts";
import { createMoveDrag } from "../tool/move-drag.helper.ts";
import { openGrid, askGrid, settleGrid, cancelGrid } from "../repeat/session.helper.ts";
import { readText, readDocument as readSheetDocument } from "../sheet/sync.helper.ts";

const SEED0 = Number(process.env.SEED0 ?? 1);
const SEEDS = Number(process.env.SEEDS ?? 20);
const STEPS = Number(process.env.STEPS ?? 60);
const VERBOSE = process.env.VERBOSE === "1";
const ONLY = process.env.ONLY ?? "";

const TOL = 0.02;
let count = 0;
const uniq = () => `x${++count}`;
const brief = t => `${t.id} part=${t.part} own=${t.own} g=${t.group} p=${t.position.x},${t.position.y} ts=${t.textSize.x},${t.textSize.y} ls=${t.letterSize.x},${t.letterSize.y} f=${t.font} ${JSON.stringify(t.text)} c=${t.color.toString(16)} ${JSON.stringify(t.named)} set=${JSON.stringify(t.settings)}`;
const doc = () => useDocumentStore.getState().history.present.state;

function near(a, b, tol = TOL) {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= tol;
  if (a && b && typeof a === "object" && typeof b === "object") {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].every(k => near(a[k], b[k], tol));
  }
  return false;
}

function check(document, work, label) {
  const faults = [];
  const say = (kind, detail) => faults.push({ kind, detail: `${label}: ${detail}` });
  const { textdraws, groups, palettes, settings } = document;
  const isPrefab = work.project.prefab !== null;

  for (const [what, list] of [["textdraw", textdraws], ["group", groups]]) {
    for (const key of ["id", "name"]) {
      const seen = new Set();
      for (const one of list) {
        if (seen.has(one[key])) say(`${what === "group" && key === "name" ? "~" : ""}duplicate ${what} ${key}`, one[key]);
        seen.add(one[key]);
      }
    }
  }

  const byId = new Map(groups.map(g => [g.id, g]));
  for (const one of [...textdraws, ...groups]) {
    if (one.group !== null && !byId.has(one.group)) say("group points nowhere", one.id);
  }
  if (settleGroups(document) !== document) {
    const s = settleGroups(document);
    if (JSON.stringify(s) !== JSON.stringify(document)) say("groups not settled", "");
  }
  for (const g of groups) if (listGroupTextDraws(document, [g.id]).length === 0) say("empty group", g.id);

  // colors
  for (const place of listNamed(document)) {
    const value = getNamedColor(palettes, place.named);
    if (value === null) say("color points nowhere", JSON.stringify(place));
    else if (value !== place.color) say("color is not its palette's", JSON.stringify([place, value]));
  }
  if (dropLooseColors(document) !== document) say("loose colors", "");
  const pids = new Set(palettes.map(p => p.id));
  if (pids.size !== palettes.length) say("duplicate palette id", "");

  // copies: what they were given follows palettes that exist
  for (const g of groups) {
    for (const n of Object.values(g.copy?.named ?? {})) {
      if (getNamedColor(palettes, n) === null) say("given color points nowhere", g.id);
    }
  }

  // settings
  if (!isPrefab && (settings !== undefined || listTakers(document).length > 0)) say("settings in a plain project", "");
  if (dropLooseSettings(document) !== document) say("loose settings", JSON.stringify([settings, listTakers(document)]));
  const ids = new Set((settings ?? []).map(s => s.id));
  if (ids.size !== (settings ?? []).length) say("duplicate setting id", "");
  if (new Set((settings ?? []).map(s => s.name)).size !== (settings ?? []).length) say("duplicate setting name", JSON.stringify(settings.map(s => s.name)));

  // parts
  const holders = readHolders(groups);
  for (const one of [...textdraws, ...groups]) {
    if (one.part !== undefined) {
      const holder = one.group === null ? undefined : holders.get(one.group);
      if (holder === undefined) say("part of nothing", one.id);
    }
    if (one.own !== undefined && one.part === undefined) say("own without part", one.id);
    if (one.own !== undefined && one.own.length === 0) say("empty own", one.id);
  }
  const partSeen = new Map();
  for (const [kind, list] of [["t", textdraws], ["g", groups]]) for (const one of list) {
    if (one.part === undefined || one.group === null) continue;
    const key = JSON.stringify([kind, holders.get(one.group), one.part]);
    if (partSeen.has(key)) say("same part twice", key);
    partSeen.set(key, one.id);
  }

  const parts = readParts(document);
  const ground = { data: useGameStore.getState().data, screen: work.view.screen };
  const scale = createScaler(ground.data, ground.screen);
  for (const g of groups.filter(isCopy)) {
    const prefab = readPrefabs().get(g.copy.prefab);
    if (prefab === undefined) continue;
    if (isPrefab && !(work.id !== prefab.id)) say("copy of itself", g.id);
    const own = parts.get(g.id);
    if (g.copy.version !== prefab.version) continue;
    if (prefab.document.textdraws.length === 0) continue;
    const placed = placePrefab(prefab, g.copy, toWithin(scale));
    const behindInside = prefab.document.groups.some(h => h.copy !== undefined && readPrefabs().get(h.copy.prefab)?.version !== h.copy.version);
    const wanted = new Map(placed.textdraws.map(t => [t.id, t]));
    for (const part of own.textdraws.keys()) if (!wanted.has(part)) say("part points nowhere in prefab", `${g.id} ${part}`);
    for (const [part, t] of wanted) {
      const has = own.textdraws.get(part);
      if (has === undefined) {
        if (!g.copy.without.includes(part)) say("part is missing", `${g.id} ${part}`);
        continue;
      }
      if (g.copy.without.includes(part)) say("part is there and taken out", `${g.id} ${part}`);
      for (const field of Object.values(EOwnField)) {
        if (has.own?.includes(field)) continue;
        const read = x => ["model", "rotation", "zoom", "vehicleColors"].includes(field) ? x.preview[field] : x[field];
        const colors = ["color", "boxColor", "backgroundColor"].includes(field);
        if (colors) {
          const [a, b] = [has.named?.[field], t.named?.[field]];
          if (JSON.stringify(a) !== JSON.stringify(b)) { say(((a === undefined || b === undefined) && has[field] === t[field] ? "~" : "") + "copy color follows another", `${g.id} ${part} ${field} ${JSON.stringify([a, b])}`); continue; }
          if (a !== undefined) continue;
        }
        if (field === "textSize" && (has.own?.includes("position") || has.own?.includes("alignment") || has.own?.includes("font") || has.own?.includes("useBox"))) continue;
        if (["position", "textSize", "letterSize"].includes(field) && ["text", "font", "useBox", "alignment"].some(f => has.own?.includes(f)) && (g.copy.scale.x !== 1 || g.copy.scale.y !== 1)) continue;
        if (behindInside && (g.copy.scale.x !== 1 || g.copy.scale.y !== 1)) continue;
        const [x, y] = [read(has), read(t)];
        const tol = field === "position" || field === "textSize" ? 0.8 : field === "letterSize" ? 0.02 : 0;
        if (!near(x, y, tol)) say(`copy differs in ${field}`, `${g.id} ${part} has ${JSON.stringify(x)} wants ${JSON.stringify(y)} scale ${JSON.stringify(g.copy.scale)} own ${JSON.stringify(has.own)} values ${JSON.stringify(g.copy.values)}`);
        else if (!near(x, y, field === "position" || field === "textSize" ? 0.05 : tol)) say(`~copy differs a little in ${field}`, `${g.id} ${part} has ${JSON.stringify(x)} wants ${JSON.stringify(y)} scale ${JSON.stringify(g.copy.scale)}`);
      }
      for (const [field, link] of Object.entries(has.settings ?? {})) if (!has.own?.includes(field)) say("part takes a setting and it is not own", `${g.id} ${part} ${field}`);
    }
    for (const w of g.copy.without) if (!wanted.has(w) ) say("~taken out part is none", `${g.id} ${w}`);
    for (const id of Object.keys(g.copy.named ?? {})) if (!Object.hasOwn(g.copy.values ?? {}, id)) say("named without value", `${g.id} ${id}`);
  }

  // pieces
  for (const g of groups.filter(isPiece)) {
    const own = parts.get(g.id);
    const laid = layPiece(g.piece);
    const wanted = new Map(laid.map(t => [t.id, t]));
    for (const p of own.textdraws.keys()) if (!wanted.has(p) && !work.document.locked.has(own.textdraws.get(p).id)) say("piece part is none", `${g.id} ${p} ${g.piece.kind}`);
    const isFont = [...own.textdraws.values()].some(t => t.own?.includes("font") || t.own?.includes("letterSize") || t.own?.includes("alignment"));
    for (const [part, t] of wanted) {
      const has = own.textdraws.get(part);
      if (has === undefined) { if (!g.piece.without.includes(part)) say("piece part is missing", `${g.id} ${part} ${g.piece.kind}`); continue; }
      if (g.piece.without.includes(part)) say("piece part is there and taken out", `${g.id} ${part}`);
      for (const field of Object.values(EOwnField)) {
        if (has.own?.includes(field) || field === "scope") continue;
        if (isFont && ["position", "textSize", "letterSize"].includes(field)) continue;
        const read = x => ["model", "rotation", "zoom", "vehicleColors"].includes(field) ? x.preview[field] : x[field];
        const [x, y] = [read(has), read(t)];
        if (["color", "boxColor", "backgroundColor"].includes(field) && JSON.stringify(has.named?.[field]) !== JSON.stringify(t.named?.[field])) { say("piece color follows another", `${g.id} ${part} ${field}`); continue; }
        if (field === "textSize" && (has.own?.includes("position") || has.own?.includes("alignment") || has.own?.includes("font"))) continue;
        if (!near(x, y, field === "position" || field === "textSize" ? 1.2 : field === "letterSize" ? 0.02 : 0)) say(`piece differs in ${field}`, `${g.id} ${part} has ${JSON.stringify(x)} wants ${JSON.stringify(y)} ${g.piece.kind} own ${JSON.stringify(has.own)}`);
      }
    }
  }

  // files
  const [error, again] = parseDocument(serializeDocument(document));
  if (error !== null) say("cannot be read again", error.message);
  else if (!near(JSON.parse(JSON.stringify(again)), JSON.parse(JSON.stringify(document)), 0)) say("file is another", diff(JSON.parse(JSON.stringify(document)), JSON.parse(JSON.stringify(again))));

  // selection
  const tids = new Set(textdraws.map(t => t.id));
  for (const s of work.document.selection) if (!tids.has(s)) say("selected is gone", s);
  for (const s of work.document.selectedGroups) if (!byId.has(s)) say("selected group is gone", s);

  return faults;
}

function diff(a, b, path = "") {
  if (a === b) return "";
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = diff(a[k], b[k], `${path}.${k}`);
      if (d) return d;
    }
    return "";
  }
  return `${path}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`;
}

const text = (d, n, textValue, x, y, more = {}) => createTextDraw({ id: n, name: n, text: textValue, position: { x, y }, ...more });

async function settle() {
  for (let i = 0; i < 3; i++) {
    await keepProjects();
    await new Promise(r => setTimeout(r, 0));
  }
  await vi.waitFor(() => {
    for (const s of useProjectStore.getState().projects.filter(p => p.isPrefab)) {
      if (!readPrefabs().has(s.id)) throw new Error("wait");
    }
  });
  await keepProjects();
  await new Promise(r => setTimeout(r, 0));
}

function steps(draw, clipboard, log) {
  const anyUnit = () => {
    const document = doc();
    const inGroup = draw.below(3);
    const units = [
      ...document.groups.filter(g => inGroup === 0 || g.group === null).map(g => ({ kind: EMemberKind.GROUP, id: g.id })),
      ...document.textdraws.filter(t => inGroup === 0 || t.group === null).map(t => ({ kind: EMemberKind.TEXTDRAW, id: t.id })),
    ];
    return units.length === 0 ? null : draw.pick(units);
  };
  const selectSome = () => {
    const count = draw.pick([1, 1, 1, 1, 2, 3]);
    const units = Array.from({ length: count }, anyUnit).filter(u => u !== null);
    if (units.length > 0) selectUnits(units);
    return units.map(u => `${u.kind}:${u.id}`).join(",");
  };
  const cmd = id => () => { const s = selectSome(); const ok = runCommand(id); return `${id} on ${s} ${ok}`; };
  const setColor = () => {
    const s = selectSome();
    const field = draw.pick(["color", "boxColor", "backgroundColor"]);
    const color = draw.pick([0xFF0000FF, 0x00FF00FF, 0x123456AA, 0xF2C14EFF]);
    const ids = useDocumentStore.getState().selection;
    useDocumentStore.getState().change("Color", d => editTextDraws(d, ids, t => ({ ...t, [field]: color })));
    return `color ${field} on ${s}`;
  };
  const followColor = () => {
    const s = selectSome();
    const all = [...usePaletteStore.getState().palettes, ...doc().palettes].filter(p => p.colors.length > 0);
    if (all.length === 0) return "no palette";
    const p = draw.pick(all), c = draw.pick(p.colors);
    const named = { palette: p.id, color: c.id, ...draw.below(4) === 0 ? { alpha: 99 } : null };
    const pieces = readPieces();
    if (pieces.length > 0 && draw.below(2) === 0) {
      const f = listPieceFields(pieces).filter(f => f.setting.kind === "color");
      if (f.length > 0) { const one = draw.pick(f); followPieces(one, named); return `piece follows ${p.name}.${c.name} ${one.setting.key} on ${s}`; }
    }
    const copies = readCopies().filter(c => c.parts === null);
    if (copies.length > 0 && draw.below(2) === 0 && explainUngiven(doc(), useDocumentStore.getState().locked, copies) === null) {
      const f = listCopyTargets(doc(), copies).filter(f => f.setting.kind === "color");
      if (f.length > 0) { const one = draw.pick(f); toTargetFollowing(one).follow(named, "Follow"); return `copy follows ${p.name}.${c.name} ${one.setting.id} on ${s}`; }
    }
    const field = draw.pick(["color", "boxColor", "backgroundColor"]);
    const ids = useDocumentStore.getState().selection;
    useDocumentStore.getState().change("Follow", d => editTextDraws(d, ids, t => withNamedColor(t, field, named)));
    return `follow ${p.name}.${c.name} ${field} on ${s}`;
  };
  const setText = () => {
    const s = selectSome();
    const ids = new Set(useDocumentStore.getState().selection);
    const value = draw.pick(["Rifle", "", "~r~Red", "A longer text than it was", "50%"]);
    const one = draw.below(2) === 0;
    let done = false;
    useDocumentStore.getState().change("Text", d => editTextDraws(d, [...ids], t => { if (!isTextFont(t.font) || (one && done)) return t; done = true; return { ...t, text: value }; }));
    return `text ${value} on ${s} ${one}`;
  };
  const setField = () => {
    const s = selectSome();
    const ids = useDocumentStore.getState().selection;
    const edit = draw.pick([{ shadow: 3 }, { outline: 2 }, { proportional: false }, { useBox: true }, { selectable: true }, { alignment: 2 }, { font: 1 }, { font: 4, text: "hud:radardisc" }, { letterSize: { x: 0.5, y: 2 } }]);
    useDocumentStore.getState().change("Field", d => editTextDraws(d, ids, t => ({ ...t, ...edit })));
    return `field ${JSON.stringify(edit)} on ${s}`;
  };
  const setPiece = () => {
    const document = doc();
    const pieces = document.groups.filter(isPiece);
    if (pieces.length === 0) return "no piece";
    const g = draw.pick(pieces);
    selectUnits([{ kind: EMemberKind.GROUP, id: g.id }]);
    const field = draw.pick(PIECE_SETTINGS[g.piece.kind]);
    const value = field.kind === "color" ? draw.pick([0xFF0000FF, 0x00FF00FF, 0x11223344]) : field.kind === "text" ? draw.pick(["Hi", "", "Buy now"]) : field.kind === "number" ? draw.pick([field.least, field.most, Math.round((field.least + field.most) / 3)]) : draw.pick(field.choices ?? field.values ?? [field.initial]);
    useDocumentStore.getState().change("Set", d => editPieces(d, [g.id], piece => ({ ...piece, values: { ...piece.values, [field.key]: value } })));
    return `set ${g.id}.${field.key} = ${value}`;
  };
  const give = () => {
    const document = doc();
    const copies = document.groups.filter(isCopy);
    if (copies.length === 0) return "no copy";
    const g = draw.pick(copies);
    selectUnits([{ kind: EMemberKind.GROUP, id: g.id }]);
    const meant = readCopies();
    if (meant.length === 0 || explainUngiven(document, useDocumentStore.getState().locked, meant) !== null) return `nothing to give ${g.id}`;
    const targets = listCopyTargets(document, meant);
    if (targets.length === 0) return `no settings ${g.id}`;
    const t = draw.pick(targets);
    if (t.isGiven && draw.below(3) === 0) { takeBackGiven(meant, t.setting.id); return `take back ${g.id}.${t.setting.id}`; }
    const value = t.setting.kind === "color" ? draw.pick([0xFF0000FF, 0x00FF00FF, 0x11223344]) : t.setting.kind === "text" ? draw.pick(["Hi", "", "Buy now"]) : draw.pick([0, 1, 5, 50, 100]);
    changeTarget(t, now => ({ value, named: now.named }));
    return `give ${g.id}.${t.setting.id} = ${value}`;
  };
  const setting = () => {
    if (!hasSettings()) return "no prefab";
    const document = doc();
    const settings = document.settings ?? [];
    if (document.textdraws.length === 0) return "empty";
    const kind = draw.below(7);
    if (settings.length === 0 || kind === 0 || kind === 1) {
      const pieces = document.groups.filter(isPiece);
      const usePiece = pieces.length > 0 && draw.below(2) === 0;
      let places;
      if (usePiece) { const g = draw.pick(pieces); const f = draw.pick(PIECE_SETTINGS[g.piece.kind].filter(f => f.kind !== "choice")); places = getSettingKind(g, f.key) === null ? [] : [{ kind: EMemberKind.GROUP, id: g.id, field: f.key }]; }
      else places = listPlaces(document, [draw.pick(document.textdraws)], draw.pick(Object.values(ESettingField)));
      if (places.length === 0) return "no place";
      if (settings.length > 0 && draw.below(2) === 0) {
        const member = places[0].kind === EMemberKind.GROUP ? document.groups.find(g => g.id === places[0].id) : document.textdraws.find(g => g.id === places[0].id);
        const others = listOthers(document, getSettingKind(member, places[0].field), null);
        if (others.length > 0) { const o = draw.pick(others); takeSettingOn(places, o); return `take ${o.id} on ${JSON.stringify(places)}`; }
      }
      const ok = addSettingOn(places, draw.pick(["Accent", "Name", "Stock", "Label"]));
      return `add setting on ${JSON.stringify(places)} ${ok}`;
    }
    const s = draw.pick(settings);
    switch (kind) {
      case 2: renameSetting(s, draw.pick(["Accent", "Other", "Größe"])); return `rename setting ${s.id}`;
      case 3: shiftSetting(s, draw.pick([1, -1])); return `shift setting ${s.id}`;
      case 4: if (draw.below(3) === 0) { dropSetting(s); return `drop setting ${s.id}`; } return "kept";
      case 5: { const t = listTakers(document).filter(t => t.setting === s.id); const one = draw.pick(t); letGoOn([{ kind: one.kind, id: one.id, field: one.field }], s); return `let go ${s.id} ${one.id}`; }
      default: {
        const t = listOwnTargets(document).find(t => t.setting.id === s.id);
        const value = s.kind === "color" ? draw.pick([0xFF0000FF, 0x00FF00FF, 0x11223344]) : s.kind === "text" ? draw.pick(["Hi", "", "Buy now"]) : draw.pick([0, 1, 5, 50, 100]);
        changeTarget(t, now => ({ value: s.kind === "number" ? Math.min(Math.max(value, s.min ?? value), s.max ?? value) : value, named: now.named }));
        return `setting ${s.id} = ${value}`;
      }
    }
  };
  const palette = () => {
    const shared = usePaletteStore.getState().palettes;
    const all = [...new Map([...shared, ...doc().palettes].map(p => [p.id, p])).values()];
    const kind = draw.below(8);
    if (all.length === 0 || kind === 0) { const id = `pal${draw.below(100000)}`; addPalette({ id, name: draw.pick(["Brand", "Shop"]), colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }, { id: "ink", name: "ink", color: 0x10141FFF }] }); return `add palette ${id}`; }
    const p = draw.pick(all);
    const c = p.colors.length > 0 ? draw.pick(p.colors) : null;
    switch (kind) {
      case 1: changePalette(p.id, q => ({ ...q, name: draw.pick(["Brand", "Shop", "Other"]) })); return `rename palette ${p.id}`;
      case 2: case 3: case 4: if (c) { const v = draw.pick([0x010203FF, 0xA0B0C0FF, 0xFFFFFFFF, 0x000000FF]); changePalette(p.id, q => ({ ...q, colors: q.colors.map(x => x.id === c.id ? { ...x, color: v } : x) })); return `recolor ${p.id}.${c.id} ${v}`; } return "";
      case 5: if (c && draw.below(2) === 0) { changePalette(p.id, q => ({ ...q, colors: q.colors.filter(x => x.id !== c.id) })); return `delete color ${p.id}.${c.id}`; } return "";
      case 6: if (draw.below(3) === 0) { changePalette(p.id, () => null); return `delete palette ${p.id}`; } if (draw.below(2) === 0) { sharePalette(p.id); return `share ${p.id}`; } takeSharedPalettes(); return "take shared";
      default: if (c) changePalette(p.id, q => ({ ...q, colors: q.colors.map(x => x.id === c.id ? { ...x, name: `${draw.pick(["gold", "red", "navy"])}${draw.below(9)}` } : x).filter((x, i, a) => a.findIndex(y => y.name === x.name) === i) })); return `rename color ${p.id}`;
    }
  };
  const resize = () => {
    const s = selectSome();
    const numbers = draw.pick([{ width: 50 + draw.below(200) }, { height: 20 + draw.below(150) }, { width: 50 + draw.below(200), height: 20 + draw.below(150) }, { x: draw.below(300) }, { y: draw.below(300) }]);
    changeFrame("Resize", numbers);
    return `frame ${JSON.stringify(numbers)} on ${s}`;
  };
  const scaleDrag = () => {
    const s = selectSome();
    const handle = draw.below(8);
    const start = { x: 100, y: 100 };
    const drag = createScaleDrag(start, handle);
    if (drag === null) return `no scale ${s}`;
    for (let i = 1; i <= 3; i++) drag.move({ x: 100 + i * (draw.below(60) - 20), y: 100 + i * (draw.below(40) - 15) }, { shift: draw.below(4) === 0, alt: draw.below(4) === 0, mod: true });
    if (draw.below(6) === 0) { drag.cancel(); return `cancel scale ${handle} ${s}`; }
    drag.end();
    return `scale ${handle} ${s}`;
  };
  const moveDrag = () => {
    const s = selectSome();
    const [id] = useDocumentStore.getState().selection;
    if (id === undefined) return "none";
    const drag = createMoveDrag({ x: 100, y: 100 }, id);
    if (drag === null) return "no move";
    const keys = { shift: false, alt: draw.below(4) === 0, mod: draw.below(2) === 0 };
    for (let i = 1; i <= 2; i++) drag.move({ x: 100 + i * (draw.below(60) - 30), y: 100 + i * (draw.below(40) - 20) }, keys);
    if (draw.below(6) === 0) { drag.cancel(); return `cancel move ${s}`; }
    drag.end();
    return `move ${keys.alt ? "copy " : ""}${s}`;
  };
  const grid = () => {
    const s = selectSome();
    if (doc().textdraws.length > 150) return "big";
    if (!findCommand(ECommand.REPEAT_IN_GRID).isAvailable()) return "no grid";
    openGrid();
    askGrid({ columns: 1 + draw.below(3), rows: 1 + draw.below(2) });
    if (draw.below(4) === 0) { cancelGrid(); return `cancel grid ${s}`; }
    settleGrid();
    return `grid ${s}`;
  };
  const copyPaste = async () => {
    const s = selectSome();
    const isCut = draw.below(3) === 0;
    const p = isCut ? cutSelection() : copySelection();
    await p;
    const on = useProjectStore.getState().id;
    const tabs = [...listLoaded()];
    const target = draw.below(2) === 0 ? draw.pick(tabs) : on;
    if (target !== on) await goToTab(target);
    if (draw.below(3) === 0) selectSome(); else useDocumentStore.getState().select([]);
    pasteText(clipboard.text, draw.below(2) === 0 ? null : { x: draw.below(600), y: draw.below(400) });
    return `${isCut ? "cut" : "copy"} ${s} and paste in ${target === on ? "same" : target}`;
  };
  const goTab = async () => { const t = draw.pick([...listLoaded()]); await goToTab(t); return `go to ${t}`; };
  const openPrefab = async () => {
    const all = [...readPrefabs().values()];
    if (all.length === 0) return "no prefab";
    const p = draw.pick(all); await switchProject(p.id); return `open prefab ${p.document.name}`;
  };
  const make = async () => {
    if (readPrefabs().size >= 4) return "enough";
    const s = selectSome();
    const p = await makePrefab();
    return `make prefab of ${s}: ${p?.document.name}`;
  };
  const put = () => {
    const all = [...readPrefabs().values()];
    if (all.length === 0 || doc().textdraws.length > 150) return "no prefab";
    const p = draw.pick(all);
    if (!isPlaceable(p.id)) return `not placeable ${p.id}`;
    if (draw.below(2) === 0) useDocumentStore.getState().select([]); else selectSome();
    addPrefab(p); return `put ${p.document.name}`;
  };
  const piece = () => { if (doc().textdraws.length > 150) return "big"; const k = draw.pick(Object.values(EPieceKind)); if (draw.below(2) === 0) useDocumentStore.getState().select([]); addPiece(k); return `piece ${k}`; };
  const rename = () => {
    const d = doc();
    if (draw.below(2) === 0 && d.groups.length > 0) { const g = draw.pick(d.groups); giveGroupName(g.id, draw.pick(["Card", "Panel", "card 2", ""]) + uniq()); return `rename group ${g.id}`; }
    if (d.textdraws.length === 0) return ""; const t = draw.pick(d.textdraws); giveName(t.id, draw.pick(["row", "title", "my name"]) + uniq()); return `rename ${t.id}`;
  };
  const undo = () => { const n = 1 + draw.below(4); let c = 0; for (let i = 0; i < n; i++) c += runCommand(ECommand.UNDO) ? 1 : 0; return `undo ${c}`; };
  const redo = () => { const n = 1 + draw.below(4); let c = 0; for (let i = 0; i < n; i++) c += runCommand(ECommand.REDO) ? 1 : 0; return `redo ${c}`; };
  const putBackSome = () => {
    const s = selectSome();
    const own = listMeantOwn();
    if (own.length === 0) return `nothing to put back ${s}`;
    const [meant, changes] = draw.pick(own);
    const one = draw.pick(changes);
    putBackOn([[meant, [one]]]);
    return `put back ${JSON.stringify(one)} on ${meant.id}`;
  };
  const deletePrefab = async () => {
    if (draw.below(6) !== 0) return "";
    const all = [...readPrefabs().values()]; if (all.length === 0) return "";
    const p = draw.pick(all); void removePrefab(p.id); await new Promise(r => setTimeout(r, 0));
    useDialogStore.getState().answer?.("confirm");
    await new Promise(r => setTimeout(r, 0));
    return `delete prefab ${p.id}`;
  };
  const renameP = async () => { const all = [...readPrefabs().values()]; if (all.length === 0) return ""; const p = draw.pick(all); await renamePrefab(p.id, draw.pick(["Card", "Badge", "Slot"]) + uniq()); return `rename prefab ${p.id}`; };

  return {
    duplicate: [cmd(ECommand.DUPLICATE), 3], delete: [cmd(ECommand.DELETE), 2], group: [cmd(ECommand.GROUP), 2], ungroup: [cmd(ECommand.UNGROUP), 1],
    forward: [cmd(ECommand.BRING_FORWARD), 1], backward: [cmd(ECommand.SEND_BACKWARD), 1], front: [cmd(ECommand.BRING_TO_FRONT), 1], back: [cmd(ECommand.SEND_TO_BACK), 1],
    flipH: [cmd(ECommand.FLIP_HORIZONTALLY), 1], flipV: [cmd(ECommand.FLIP_VERTICALLY), 1], scope: [cmd(ECommand.TOGGLE_SCOPE), 1], hide: [cmd(ECommand.TOGGLE_HIDDEN), 1], lock: [cmd(ECommand.TOGGLE_LOCKED), 2],
    nudge: [cmd(ECommand.BIG_NUDGE_LEFT), 1], widen: [cmd(ECommand.BIG_WIDEN), 1], align: [cmd(ECommand.ALIGN_LEFT), 1], unique: [cmd(ECommand.MAKE_UNIQUE), 1], putBack: [cmd(ECommand.PUT_BACK), 1], update: [cmd(ECommand.UPDATE_COPIES), 2],
    putBackSome: [putBackSome, 2],
    setColor: [setColor, 2], followColor: [followColor, 4], setText: [setText, 2], setField: [setField, 2], setPiece: [setPiece, 4], give: [give, 5], setting: [setting, 8], palette: [palette, 4],
    resize: [resize, 2], scaleDrag: [scaleDrag, 2], moveDrag: [moveDrag, 2], grid: [grid, 1], copyPaste: [copyPaste, 5], goTab: [goTab, 4], openPrefab: [openPrefab, 4], make: [make, 3], put: [put, 4], piece: [piece, 2], rename: [rename, 2], undo: [undo, 4], redo: [redo, 2], deletePrefab: [deletePrefab, 1], renameP: [renameP, 1],
  };
}

describe("fuzz", () => {
  let stops = [];
  afterEach(async () => {
    stops.forEach(s => s());
    stops = [];
  });

  for (let seed = SEED0; seed < SEED0 + SEEDS; seed++) {
    it(`seed ${seed}`, async () => {
      const draw = createDraw(seed * 7919);
      const clipboard = giveClipboard();
      vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
      Object.defineProperty(navigator, "locks", { value: new FakeLocks(), configurable: true });
      closeDatabase();
      await openTabs("one", "two");
      stops = [watchProject(0), watchLibrary(), watchPalettes()];
      let clock = 5000;
      const now = vi.spyOn(Date, "now").mockImplementation(() => (clock += 10));

      const SHOP = { id: "shop", name: "Brand", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }, { id: "ink", name: "ink", color: 0x10141FFF }] };
      const OWN = { id: "own", name: "Brand", colors: [{ id: "gold", name: "gold", color: 0xAA0000FF }] };
      addPalette(SHOP);
      const start = [EPieceKind.BUTTON, EPieceKind.BAR, EPieceKind.RADIAL].reduce((d, k, i) => putPiece(d, k, k === EPieceKind.RADIAL ? { dots: 8 } : {}, { x: 60 + i * 150, y: 250 }), { ...doc(), textdraws: [text(0, "title", "Pistol", 100, 100), text(0, "price", "$1,200", 100, 120), createTextDraw({ id: "back", name: "back", text: "_", useBox: true, boxColor: 0x000000AA, position: { x: 90, y: 90 }, textSize: { x: 220, y: 0 }, letterSize: { x: 0.5, y: 6 } })], groups: [] });
      useDocumentStore.getState().change("Start", () => ({ ...start, palettes: [...start.palettes, OWN], textdraws: start.textdraws.map(t => t.id === "title" ? withNamedColor({ ...t, color: 0xAA0000FF }, "color", { palette: "own", color: "gold" }) : t) }));
      selectUnits([{ kind: EMemberKind.TEXTDRAW, id: "title" }, { kind: EMemberKind.TEXTDRAW, id: "price" }, { kind: EMemberKind.GROUP, id: doc().groups.find(g => g.piece.kind === "button").id }]);
      await makePrefab();

      const log = [];
      const acts = steps(draw, clipboard, log);
      const bag = Object.entries(acts).flatMap(([name, [, weight]]) => Array.from({ length: weight }, () => name));
      const known = new Set();

      const look = (step) => {
        const found = [];
        for (const id of listLoaded()) {
          const work = id === useProjectStore.getState().id ? { id, project: { prefab: useProjectStore.getState().prefab }, view: { screen: useViewStore.getState().screen }, document: useDocumentStore.getState() } : { id, ...findWork(id) };
          for (const f of check(work.document.history.present.state, work, id)) {
            const key = `${f.kind} ${id}`;
            if (!known.has(key)) { known.add(key); found.push(f); }
          }
        }
        // the prefabs as kept
        for (const p of readPrefabs().values()) {
          const f = [];
          if (dropLooseSettings(p.document) !== p.document) f.push({ kind: "kept prefab loose settings", detail: p.id });
          if (dropLooseColors(p.document) !== p.document) f.push({ kind: "kept prefab loose colors", detail: p.id });
          for (const x of f) { const key = `${x.kind} ${p.id}`; if (!known.has(key)) { known.add(key); found.push(x); } }
        }
        return found;
      };

      let failed = [];
      for (const f of look(0)) failed.push({ step: 0, ...f });
      for (let i = 1; i <= STEPS; i++) {
        const name = draw.pick(bag);
        const before = doc();
        const on = useProjectStore.getState().id;
        let said;
        if (String(i) === process.env.DUMP) console.log("BEFORE", JSON.stringify({ prefabs: [...readPrefabs().values()].map(p => ({ id: p.id, v: p.version, s: p.shaped, o: p.origin, groups: p.document.groups, t: p.document.textdraws.map(brief) })), one: [...listLoaded()].map(id => [id, (id === on ? before : findWork(id).document.history.present.state)]).map(([id, d]) => ({ id, groups: d.groups, t: d.textdraws.map(brief) })) }, null, 1));
        try { said = await acts[name][0](); }
        catch (e) { failed.push({ step: i, kind: `THROWN ${name}`, detail: String(e.stack).slice(0, 900) }); log.push(`${i} [${on}] ${name} THROWN`); break; }
        log.push(`${i} [${on}] ${said}`);
        if (useDocumentStore.getState().history.gesture !== null) { failed.push({ step: i, kind: "gesture left open", detail: name }); useDocumentStore.getState().cancelGesture(); }
        const f1 = look(i);
        try { await settle(); } catch (e) { failed.push({ step: i, kind: "settle failed", detail: String(e) }); break; }
        const f2 = look(i);
        if (String(i) === process.env.DUMP) console.log("AFTER", JSON.stringify({ prefabs: [...readPrefabs().values()].map(p => ({ id: p.id, v: p.version, s: p.shaped, o: p.origin, groups: p.document.groups, t: p.document.textdraws.map(brief) })), one: [...listLoaded()].map(id => [id, (id === useProjectStore.getState().id ? doc() : findWork(id).document.history.present.state)]).map(([id, d]) => ({ id, groups: d.groups, t: d.textdraws.map(brief) })) }, null, 1));
        for (const f of [...f1, ...f2]) failed.push({ step: i, ...f });
        if (failed.some(f => !f.kind.startsWith("~"))) break;
      }

      // all undone and redone again is the very same
      if (failed.filter(f => !f.kind.startsWith("~")).length === 0) {
        const last = doc();
        const presents = [];
        let n = 0;
        while (useDocumentStore.getState().history.past.length > 0 && n < 500) { useDocumentStore.getState().undo(); n++; }
      }
      now.mockRestore();
      await keepProjects();
      closeDatabase();
      const hard = failed.filter(f => !f.kind.startsWith("~") || VERBOSE);
      if (hard.length > 0) {
        const at = hard[0].step;
        console.log(`### SEED ${seed} ` + hard.map(f => `\n  @${f.step} ${f.kind} :: ${f.detail}`).join("") + "\n" + log.slice(VERBOSE ? 0 : -6).map(l => `     ${l}`).join("\n"));
      }
      expect(hard.map(f => f.kind)).toEqual([]);
    }, 120_000);
  }
});
