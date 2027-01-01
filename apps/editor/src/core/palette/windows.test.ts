import type { IDocument, INamedColor, IPalette } from "@satd/model";

import { createDocument, createTextDraw, dropLooseColors, EColorField, isSamePalette, withAlpha } from "@satd/model";
import { describe, expect, it, vi } from "vitest";

import { PALETTES_STORAGE_KEY } from "../consts/storage.const.ts";



/*
 * Two windows of the editor with two projects each, in which things are done by chance: colors, palettes, undo and redo, in any order, with the browser telling
 * the other window of a change at once or a while later. All of it is held against a simple model, which knows no document, no history and no store:
 * a project is a list of what it was after each step, and a rule is written down as it is said in words.
 */

/**
 * @description
 * A color, and what it follows
 */
interface IMeant {

  /**
   * @description
   * The number
   */
  readonly color: number;

  /**
   * @description
   * What it follows, or null where it is free
   */
  readonly named: INamedColor | null;
}

/**
 * @description
 * What a project is after a step
 */
interface IState {

  /**
   * @description
   * Its palettes
   */
  readonly palettes: ReadonlyArray<IPalette>;

  /**
   * @description
   * Its colors, by what they are of
   */
  readonly colors: Readonly<Record<string, IMeant>>;

  /**
   * @description
   * What followed a color that somebody took away elsewhere
   */
  readonly lost: Readonly<Record<string, IMeant>>;
}

/**
 * @description
 * What became of a palette of the browser
 */
interface IEffect {

  /**
   * @description
   * What it was
   */
  readonly before: IPalette | null;

  /**
   * @description
   * What it is
   */
  readonly after: IPalette | null;

  /**
   * @description
   * Where it stood
   */
  readonly index: number;
}

/**
 * @description
 * A project
 */
interface IModelProject {

  /**
   * @description
   * What it was after each step, the first before any
   */
  steps: Array<{ readonly state: IState; readonly effects: ReadonlyArray<IEffect> }>;

  /**
   * @description
   * At which of them it is
   */
  at: number;

  /**
   * @description
   * Which palettes the last step followed with nothing done since, or null for any other step
   */
  run: string | null;
}

/**
 * @description
 * A window
 */
interface IModelWindow {

  /**
   * @description
   * Its projects
   */
  readonly projects: ReadonlyArray<IModelProject>;

  /**
   * @description
   * Which of them is on
   */
  on: number;

  /**
   * @description
   * The palettes of the browser as the window heard of them last
   */
  known: ReadonlyArray<IPalette>;
}

const COLORS = [0x01010101, 0x020202FF, 0x030303FF, 0x04040480];
const IDS = ["gold", "ink", "sky"];
const KEYS = ["a", "b"].flatMap(id => Object.values(EColorField).map(field => `${id} ${field}`));

const idOf = ({ after, before }: IEffect): string => (after ?? before)!.id;
const find = (palettes: ReadonlyArray<IPalette>, id: string): IPalette | null => palettes.find(palette => palette.id === id) ?? null;
const isSameNamed = (first: INamedColor | null, second: INamedColor | null): boolean => first?.palette === second?.palette && first?.color === second?.color && first?.alpha === second?.alpha;

/**
 * @description
 * Tell what something has that follows a color
 *
 * @param palettes - The palettes there are
 * @param named - What it follows
 * @returns The number, or null where that is not there
 */
function look(palettes: ReadonlyArray<IPalette>, named: INamedColor): number | null {
  const color = find(palettes, named.palette)?.colors.find(({ id }) => id === named.color)?.color;

  return color === undefined ? null : named.alpha === undefined ? color : withAlpha(color, named.alpha);
}

/**
 * @description
 * Tell which palettes something follows
 *
 * @param colors - The colors
 * @returns The ids
 */
function used(colors: IState["colors"]): ReadonlySet<string> {
  return new Set(Object.values(colors).flatMap(({ named }) => named?.palette ?? []));
}

/**
 * @description
 * Bring a project together after something was changed in it, by the rules in words: a number that was changed by itself follows nothing, but for its alpha,
 * everything else is what the palette has, what is not there is not followed, and a palette of the browser goes with the last thing that follows it
 *
 * @param before - What it was
 * @param now - What it is as it was changed
 * @param shared - The palettes of the browser
 * @returns What it is
 */
function settle(before: IState, now: IState, shared: ReadonlyArray<IPalette>): IState {
  const colors = Object.fromEntries(Object.entries(now.colors).map(([key, { color, named }]): [string, IMeant] => {
    const meant = named === null ? color : look(now.palettes, named);

    if (named === null || meant === null || meant === color) {
      return [key, { color, named: meant === null ? null : named }];
    }

    const was = before.colors[key]!;

    if (was.color === color || !isSameNamed(was.named, named)) {
      return [key, { color: meant, named }];
    }

    const whole = look(now.palettes, { palette: named.palette, color: named.color })!;
    const own = color & 0xFF;

    return [key, { color, named: withAlpha(whole, 0) !== withAlpha(color, 0) ? null : { palette: named.palette, color: named.color, ...own === (whole & 0xFF) ? null : { alpha: own } } }];
  }));
  const [was, is] = [used(before.colors), used(colors)];

  return { ...now, colors, palettes: now.palettes.filter(({ id }) => !was.has(id) || is.has(id) || find(shared, id) === null) };
}

/**
 * @description
 * Add a step to a project
 *
 * @param project - The project
 * @param state - What it is after it
 * @param effects - What the step did to the palettes of the browser, nothing unless given
 */
function push(project: IModelProject, state: IState, effects: ReadonlyArray<IEffect> = []): void {
  project.steps = [...project.steps.slice(0, project.at + 1), { state, effects }];
  project.at++;
  project.run = null;
}

/**
 * @description
 * Have a project follow what became of the palettes of the browser
 *
 * @param project - The project
 * @param effects - What became of each
 * @param shared - The palettes of the browser now
 */
function follow(project: IModelProject, effects: ReadonlyArray<IEffect>, shared: ReadonlyArray<IPalette>): void {
  const { effects: done, state } = project.steps[project.at]!;
  const lost = Object.entries(state.lost);
  // A color that is back has what it had lost follow it again, this once: what is another color by then is on its own.
  const isReturned = ([, { color, named }]: readonly [string, IMeant]): boolean => effects.some(({ after }) => after !== null && look([after], named!) === color);
  const returned = Object.fromEntries(lost.filter(isReturned));
  const gone = lost.filter(entry => !isReturned(entry));
  let { palettes } = state;

  project.steps[project.at] = { state: { ...state, lost: Object.fromEntries(gone) }, effects: done };

  for (const effect of effects) {
    const own = find(state.palettes, idOf(effect));

    if (own === null) {
      const isWanted = effect.after !== null && Object.values(returned).some(({ named }) => named!.palette === idOf(effect));

      palettes = isWanted ? [...palettes, effect.after!] : palettes;
    }
    else if (effect.before !== null && isSamePalette(own, effect.before)) {
      palettes = palettes.flatMap(palette => palette === own ? effect.after ?? [] : palette);
    }
  }

  if (palettes === state.palettes) {
    return;
  }

  const followed = settle(state, { ...state, palettes }, []);
  const colors = Object.fromEntries(Object.entries(followed.colors).map(([key, meant]) => {
    const old = returned[key];

    return [key, old !== undefined && meant.named === null && meant.color === old.color && look(palettes, old.named!) === old.color ? old : meant];
  }));
  const [was, is] = [used(state.colors), used(colors)];
  const left = palettes.filter(({ id }) => is.has(id) || (find(state.palettes, id) !== null && (!was.has(id) || find(shared, id) === null)));

  if (left.length === state.palettes.length && left.every((palette, index) => palette === state.palettes[index])) {
    return;
  }

  const freed = Object.entries(state.colors).filter(([, { named }]) => named !== null);
  const next = { palettes: left, colors, lost: Object.fromEntries([...gone, ...freed].filter(([key]) => colors[key]!.named === null)) };
  const run = effects.map(idOf).join();

  if (project.run !== run) {
    push(project, next);
    project.run = run;

    return;
  }

  const { effects: made, state: before } = project.steps[project.at - 1]!;
  // One that went and is back stands behind the others.
  const write = ({ colors: written, palettes: all }: Pick<IState, "colors" | "palettes">): string => JSON.stringify([all.toSorted((first, second) => first.id < second.id ? -1 : 1), written]);

  if (write(before) === write(next)) {
    project.steps = [...project.steps.slice(0, project.at - 1), { state: { ...before, lost: next.lost }, effects: made }];
    project.at--;
    project.run = null;
  }
  else {
    project.steps[project.at] = { state: next, effects: [] };
  }
}

/**
 * @description
 * Tell what is other in the palettes of the browser than a window knows
 *
 * @param known - What it knows
 * @param kept - What there is
 * @returns What became of each
 */
function compare(known: ReadonlyArray<IPalette>, kept: ReadonlyArray<IPalette>): ReadonlyArray<IEffect> {
  return [
    ...known.filter(({ id }) => find(kept, id) === null).map(palette => ({ before: palette, after: null, index: 0 })),
    ...kept.filter(palette => !isSamePalette(find(known, palette.id), palette)).map(palette => ({ before: find(known, palette.id), after: palette, index: 0 })),
  ];
}

/**
 * @description
 * Open a window of the editor, with stores and everything else of its own
 *
 * @returns What a test does in it
 */
async function openWindow() {
  vi.resetModules();
  await import("@satd/language/english");

  const [{ useDocumentStore }, { usePaletteStore }, { useProjectStore }, { useTabsStore }, change, { watchPalettes }, { goToTab }, { findWork }, { leaveFor }] = await Promise.all([
    import("../../state/document.state.ts"),
    import("../../state/palette.state.ts"),
    import("../../state/project.state.ts"),
    import("../../state/tabs.state.ts"),
    import("./change.helper.ts"),
    import("./watch.helper.ts"),
    import("../tabs/going.helper.ts"),
    import("../tabs/work.helper.ts"),
    import("../../test/tabs.ts"),
  ]);

  return {
    ...change,
    goToTab,
    store: useDocumentStore,
    palettes: usePaletteStore,
    watchPalettes,
    read: (id: string) => findWork(id)!.document.history,
    begin(...documents: ReadonlyArray<IDocument>): void {
      useDocumentStore.setState(useDocumentStore.getInitialState(), true);
      usePaletteStore.setState(usePaletteStore.getInitialState(), true);
      useProjectStore.setState(useProjectStore.getInitialState(), true);
      useTabsStore.setState(useTabsStore.getInitialState(), true);
      documents.forEach(leaveFor);
    },
  };
}

/**
 * @description
 * Make what draws numbers by chance, the same ones each time for the same seed
 *
 * @param seed - Where it begins
 * @returns Gives a whole number from 0 to below the one it is given
 */
function createBelow(seed: number): (limit: number) => number {
  let state = seed * 7919 + 1;

  return (limit) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;

    return Math.floor(state / 2_147_483_648 * limit);
  };
}

/**
 * @description
 * Read a document as the model has a project
 *
 * @param document - The document
 * @returns Its palettes and its colors
 */
function toState(document: IDocument): Pick<IState, "colors" | "palettes"> {
  return {
    palettes: document.palettes,
    colors: Object.fromEntries(document.textdraws.flatMap(textdraw => Object.values(EColorField).map(field => [`${textdraw.id} ${field}`, { color: textdraw[field], named: textdraw.named?.[field] ?? null }]))),
  };
}

describe("two windows with two projects each, in which things are done by chance", () => {
  it("should have every project, every step and the palettes of the browser as a simple model of all of it says", { timeout: 60_000 }, async () => {
    const windows = [await openWindow(), await openWindow()];
    const stops = windows.map(({ watchPalettes }) => watchPalettes());
    const done = new Map<string, number>();

    for (let seed = 0; seed < 120; seed++) {
      const below = createBelow(seed);
      const pick = <T>(list: ReadonlyArray<T>): T | undefined => list[below(list.length)];
      // What a window remembers of a project goes by its id, which is its name here.
      const documents = ["one", "two", "three", "four"].map(name => createDocument({ name: `${name} ${seed}`, textdraws: ["a", "b"].map(id => createTextDraw({ id, name: id })) }));
      const model: ReadonlyArray<IModelWindow> = [0, 1].map(index => ({
        projects: documents.slice(index * 2, index * 2 + 2).map(document => ({ steps: [{ state: { ...toState(document), lost: {} }, effects: [] }], at: 0, run: null })),
        on: 1,
        known: [],
      }));
      let kept: ReadonlyArray<IPalette> = [];
      let made = 0;

      localStorage.clear();
      windows.forEach((window, index) => window.begin(...documents.slice(index * 2, index * 2 + 2)));

      const spread = (window: IModelWindow, effects: ReadonlyArray<IEffect>, but: IModelProject | null): void => {
        for (const effect of effects) {
          const id = idOf(effect);

          kept = effect.after === null
            ? kept.filter(palette => palette.id !== id)
            : find(kept, id) === null ? kept.toSpliced(effect.index, 0, effect.after) : kept.map(palette => palette.id === id ? effect.after! : palette);
        }

        window.known = kept;
        window.projects.filter(project => project !== but).forEach(project => follow(project, effects, kept));
      };
      const hear = (window: IModelWindow): void => {
        const effects = compare(window.known, kept);

        window.known = kept;

        if (effects.length > 0) {
          window.projects.forEach(project => follow(project, effects, kept));
        }
      };

      for (let turn = 0; turn < 40; turn++) {
        const place = below(2);
        const [window, mine] = [windows[place]!, model[place]!];
        const project = mine.projects[mine.on]!;
        const { state } = project.steps[project.at]!;
        const act = ["paint", "fade", "link", "link", "link", "recolor", "recolor", "recolor", "rename", "drop", "grow", "delete", "add", "add", "share", "take", "undo", "undo", "undo", "redo", "redo", "go", "hear"][below(23)]!;
        const all = [...state.palettes, ...mine.known.filter(({ id }) => find(state.palettes, id) === null)];
        const palette = pick(all);
        const entry = palette === undefined ? undefined : pick(palette.colors);
        const key = pick(KEYS)!;
        const [id = "", field = ""] = key.split(" ");
        const paint = (meant: IMeant): void => {
          const named = meant.named ?? undefined;

          window.store.getState().change("Paint", document => ({
            ...document,
            textdraws: document.textdraws.map((textdraw) => {
              if (textdraw.id !== id) {
                return textdraw;
              }

              const { named: _named, ...values } = textdraw;
              const links = Object.fromEntries(Object.entries({ ...textdraw.named, [field]: named }).filter(([, link]) => link !== undefined));

              return { ...values, [field]: meant.color, ...Object.keys(links).length === 0 ? null : { named: links } };
            }),
          }));

          const brought = meant.named === null || find(state.palettes, meant.named.palette) !== null ? null : find(mine.known, meant.named.palette);
          const next = settle(state, { ...state, palettes: brought === null ? state.palettes : [...state.palettes, brought], colors: { ...state.colors, [key]: meant } }, mine.known);

          push(project, next);
        };
        const change = (make: (palette: IPalette) => IPalette | null): void => {
          if (palette === undefined) {
            return;
          }

          window.changePalette(palette.id, make);
          hear(mine);

          const now = project.steps[project.at]!.state;
          const [own, shared] = [find(now.palettes, palette.id), find(kept, palette.id)];
          const from = own ?? shared;
          const next = from === null ? null : make(from);

          if (from === null || isSamePalette(from, next)) {
            return;
          }

          const isLocal = own !== null && !isSamePalette(own, shared);
          const palettes = now.palettes.flatMap(other => other === own ? next ?? [] : other);

          push(project, settle(now, { ...now, palettes }, mine.known), isLocal ? [] : [{ before: shared, after: next, index: kept.findIndex(other => other.id === palette.id) }]);

          if (!isLocal) {
            spread(mine, project.steps[project.at]!.effects, project);
          }
        };

        done.set(act, (done.get(act) ?? 0) + 1);

        switch (act) {
          case "paint": {
            const meant = { ...state.colors[key]!, color: pick(COLORS)! };

            // What has the number already is not changed by it.
            if (meant.color !== state.colors[key]!.color) {
              paint(meant);
            }

            break;
          }

          case "fade": {
            const meant = { ...state.colors[key]!, color: withAlpha(state.colors[key]!.color, below(3) * 100) };

            if (meant.color !== state.colors[key]!.color) {
              paint(meant);
            }

            break;
          }

          case "link":
            if (palette !== undefined && entry !== undefined) {
              paint({ color: state.colors[key]!.color, named: { palette: palette.id, color: entry.id, ...below(4) === 0 ? { alpha: below(3) * 100 } : null } });
            }

            break;

          case "recolor":
            change(from => ({ ...from, colors: from.colors.map(color => color.id === entry?.id ? { ...color, color: COLORS[(made + turn) % COLORS.length]! } : color) }));
            break;

          case "rename":
            change(from => ({ ...from, name: `R${turn}` }));
            break;

          case "drop":
            change(from => ({ ...from, colors: from.colors.filter(color => color.id !== entry?.id) }));
            break;

          case "grow": {
            const free = IDS.filter(color => palette?.colors.every(other => other.id !== color));

            change(from => free[0] === undefined || from.colors.some(color => color.id === free[0]) ? from : { ...from, colors: [...from.colors, { id: free[0], name: free[0], color: COLORS[turn % COLORS.length]! }] });
            break;
          }

          case "delete":
            change(() => null);
            break;

          case "add": {
            if (kept.length > 2) {
              break;
            }

            const added = { id: `p${made++}`, name: `P${made}`, colors: IDS.slice(0, 2).map((color, index) => ({ id: color, name: color, color: COLORS[(made + index) % COLORS.length]! })) };

            window.addPalette(added);
            hear(mine);
            push(project, project.steps[project.at]!.state, [{ before: null, after: added, index: kept.length }]);
            spread(mine, project.steps[project.at]!.effects, project);
            break;
          }

          case "share": {
            const own = pick(state.palettes);

            if (own === undefined) {
              break;
            }

            window.sharePalette(own.id);
            hear(mine);

            const now = find(project.steps[project.at]!.state.palettes, own.id);
            const shared = find(kept, own.id);

            if (now !== null && !isSamePalette(now, shared)) {
              // Every palette of this test has a name of its own.
              push(project, project.steps[project.at]!.state, [{ before: shared, after: now, index: shared === null ? kept.length : kept.findIndex(other => other.id === own.id) }]);
              spread(mine, project.steps[project.at]!.effects, project);
            }

            break;
          }

          case "take": {
            window.takeSharedPalettes();
            hear(mine);

            const now = project.steps[project.at]!.state;
            const palettes = now.palettes.map(own => find(kept, own.id) ?? own);

            if (palettes.some((own, index) => !isSamePalette(own, now.palettes[index]!))) {
              push(project, settle(now, { ...now, palettes }, mine.known));
            }

            break;
          }

          case "undo":

          case "redo": {
            const isUndo = act === "undo";
            const step = project.steps[isUndo ? project.at : project.at + 1];

            window.store.getState()[act]();

            if (step === undefined || (isUndo && project.at === 0)) {
              break;
            }

            project.at += isUndo ? -1 : 1;
            project.run = null;

            if (step.effects.length > 0) {
              const heard = compare(mine.known, kept);
              const effects = step.effects.map(({ after, before, index }) => isUndo ? { before: after, after: before, index } : { before, after, index }).filter(effect => isSamePalette(find(kept, idOf(effect)), effect.before));

              mine.known = kept;
              spread(mine, effects, project);

              if (heard.length > 0) {
                mine.projects.forEach(other => follow(other, heard, kept));
              }
            }

            break;
          }

          case "go":
            mine.on = 1 - mine.on;
            await window.goToTab(documents[place * 2 + mine.on]!.name);
            break;

          default:
            globalThis.window.dispatchEvent(new StorageEvent("storage", { key: PALETTES_STORAGE_KEY }));
            model.forEach(hear);
        }

        await Promise.resolve();

        const where = `seed ${seed}, turn ${turn}, ${act}`;

        expect((JSON.parse(localStorage.getItem(PALETTES_STORAGE_KEY) ?? "{\"palettes\":[]}") as { palettes: unknown }).palettes, where).toEqual(kept);

        for (const [index, { known, projects }] of model.entries()) {
          expect(windows[index]!.palettes.getState().palettes, where).toEqual(known);

          for (const [count, { at, steps }] of projects.entries()) {
            const history = windows[index]!.read(documents[index * 2 + count]!.name);
            const { state: document } = history.present;

            expect([history.past.length, history.future.length], `${where}, ${document.name}`).toEqual([at, steps.length - 1 - at]);
            expect(toState(document), `${where}, ${document.name}`).toEqual({ palettes: steps[at]!.state.palettes, colors: steps[at]!.state.colors });
            expect(dropLooseColors(document)).toBe(document);
          }
        }
      }
    }

    // Everything there is was done, and often.
    expect([...done.values()].every(count => count > 50)).toBe(true);

    stops.forEach(stop => stop());
  });
});
