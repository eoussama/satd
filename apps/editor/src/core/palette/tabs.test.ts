import type { IDocument, INamedColor, IPalette } from "@satd/model";
import type { IKnownPrefab } from "../types/prefab.type.ts";

import { dropLooseColors, EColorField, withNamedColor } from "@satd/model";
import { createCopyContent } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { keepPalettes, makePalette } from "../../test/palettes.ts";
import { makePrefab } from "../../test/prefabs.ts";
import { openTabs } from "../../test/tabs.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { toPrefabProject, watchLibrary } from "../prefab/library.helper.ts";
import { keepProject, keepProjects, watchProject } from "../project/autosave.helper.ts";
import { switchProject } from "../project/manage.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readProject, writeProject } from "../storage/projects.helper.ts";
import { closeTab } from "../tabs/closing.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { addPalette, changePalette, dragPalette } from "./change.helper.ts";
import { watchPalettes } from "./watch.helper.ts";



/*
 * A window with three projects on tabs and two prefabs, in which things are done by chance. Whatever is done to a palette, and whatever tabs are opened, closed, gone to
 * or read anew after that, one undo has everything be what it was: every color, what it follows, what is a copy's own, and the palettes of the browser. A redo has it as it was done.
 * What two windows do to one another, and what each step comes to, is held to a model in windows.test.ts.
 */

const COLORS = [0x01010101, 0x020202FF, 0x04040480, 0xF2C14EFF];
const FIELDS = Object.values(EColorField);
const PROJECTS = ["one", "two", "three"];
const PREFABS = ["p1", "p2"];

let stops: ReadonlyArray<() => void> = [];

/**
 * @description
 * Make what draws numbers by chance, the same ones each time for the same seed
 *
 * @param seed - Where it begins
 * @returns Picks something out of a list
 */
function createPick(seed: number): <T>(list: ReadonlyArray<T>) => T {
  let state = seed * 7919 + 17;

  return (list) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;

    return list[Math.floor(state / 2_147_483_648 * list.length)]!;
  };
}

/**
 * @description
 * Make a palette with a gold and an ink
 *
 * @param id - Its id
 * @returns The palette
 */
function make(id: string): IPalette {
  return makePalette(id, { gold: 0xF2C14EFF, ink: 0x10141FFF });
}

/**
 * @description
 * Make a prefab whose label is gold
 *
 * @param id - Its id
 * @param palette - The id of the palette the gold is of
 * @returns The prefab
 */
function makeGilded(id: string, palette: string): IKnownPrefab {
  const prefab = makePrefab(id, id);
  const textdraws = prefab.document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, color: 0xF2C14EFF, named: { color: { palette, color: "gold" } } } : textdraw);

  return { ...prefab, document: { ...prefab.document, palettes: [make(palette)], textdraws } };
}

/**
 * @description
 * Let everything that was begun come to its end: what follows, and what the browser keeps of it
 *
 * @returns A promise that settles once it has
 */
async function rest(): Promise<void> {
  for (let turn = 0; turn < 3; turn++) {
    await new Promise(resolve => setTimeout(resolve, 0));
    await keepProjects();
  }
}

/**
 * @description
 * Read the colors and the palettes of everything there is, as the window has it, or the browser where the window does not
 *
 * @returns Those of each project and prefab, and the palettes of the browser
 */
async function read(): Promise<object> {
  const toColors = ({ palettes, textdraws }: IDocument): object => ({
    palettes: palettes.toSorted((first, second) => first.id < second.id ? -1 : 1),
    colors: textdraws.map(textdraw => [textdraw.id, ...FIELDS.map(field => [textdraw[field], textdraw.named?.[field], textdraw.own?.includes(field) === true])]),
  });
  const documents = await Promise.all([...PROJECTS, ...PREFABS].map(async id => [id, toColors(findWork(id)?.document.history.present.state ?? (await readProject(id))[1]!.project.document)]));

  return { ...Object.fromEntries(documents), shared: usePaletteStore.getState().palettes };
}

describe("palettes with several tabs and prefabs, in which things are done by chance", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    Object.defineProperty(navigator, "locks", { value: new FakeLocks(), configurable: true });
  });

  afterEach(async () => {
    stops.forEach(stop => stop());
    await keepProjects();
    closeDatabase();
    Reflect.deleteProperty(navigator, "locks");
    vi.unstubAllGlobals();
  });

  it.each(Array.from({ length: 12 }, (_, seed) => seed))("should be all as it was after one undo, and as it was done after a redo: %i", { timeout: 60_000 }, async (seed) => {
    const pick = createPick(seed);

    keepPalettes(make("a"), make("b"));
    await openTabs(...PROJECTS);

    for (const prefab of [makeGilded("p1", "a"), makeGilded("p2", "b")]) {
      const [, summary] = await writeProject(prefab.id, toPrefabProject(prefab), Date.now());

      useProjectStore.getState().keep(summary!, null);
    }

    stops = [watchProject(0), watchLibrary(), watchPalettes()];
    await rest();

    /**
     * @description
     * Do something in the project that is on: put a prefab into it, give a color a number, have it follow another one, or let go of what it follows
     */
    const edit = (): void => {
      const { change, history } = useDocumentStore.getState();
      const { palettes, textdraws } = history.present.state;
      const [act, field, known] = [pick(["put", "link", "link", "paint", "free"]), pick(FIELDS), pick([...palettes, ...usePaletteStore.getState().palettes])];
      const [{ id }, color] = [pick(textdraws), known === undefined ? undefined : pick(known.colors)];
      const link = (named: INamedColor | undefined): void => change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? withNamedColor(textdraw, field, named) : textdraw) }));

      if (act === "put") {
        const { groups, palettes: given, textdraws: parts } = createCopyContent(pick(usePrefabStore.getState().prefabs));

        change("Add prefab", document => insertTextDraws(document, parts, groups, null, given)[0]);
      }
      else if (act === "paint") {
        change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, [field]: pick(COLORS) } : textdraw) }));
      }
      else if (act === "free") {
        link(undefined);
      }
      else if (known !== undefined && color !== undefined) {
        link({ palette: known.id, color: color.id, ...pick([true, false]) ? null : { alpha: 100 } });
      }
    };

    for (let round = 0; round < 10; round++) {
      for (let count = pick([0, 1, 2, 3]); count > 0; count--) {
        await goToTab(pick(useTabsStore.getState().tabs).id);
        edit();
      }

      await rest();

      const before = await read();
      const { id: on } = useProjectStore.getState();
      const { palettes } = usePaletteStore.getState();
      const { state } = useDocumentStore.getState().history.present;
      const [id, color, act] = [pick(palettes)?.id ?? "", pick(COLORS), pick(["recolor", "drag", "drop", "rename", "delete", "add"])];
      const recolor = (palette: IPalette): IPalette => ({ ...palette, colors: palette.colors.map((entry, index) => index === 0 ? { ...entry, color } : entry) });

      if (act === "add" && palettes.length < 4) {
        addPalette(make(`new ${round}`));
      }
      else if (act === "drag") {
        const drag = dragPalette(id, "Change color");

        drag?.move(palette => ({ ...palette, colors: [] }));
        drag?.move(recolor);
        drag?.end(true);
      }
      else {
        changePalette(id, act === "delete" ? () => null : act === "drop" ? palette => ({ ...palette, colors: palette.colors.slice(1) }) : act === "rename" ? palette => ({ ...palette, name: `${round}` }) : recolor);
      }

      if (useDocumentStore.getState().history.present.state === state) {
        continue;
      }

      await rest();

      const [after, since] = [await read(), pick(["nothing", "open", "close", "go", "edit", "read"])];
      const where = `round ${round}, ${act} ${id} on ${on}, then ${since}`;
      const others = useTabsStore.getState().tabs.filter(tab => tab.id !== on && tab.work !== null);

      if (since === "open") {
        await switchProject(pick(PREFABS));
      }
      else if (since === "close" && others.some(tab => PREFABS.includes(tab.id))) {
        await closeTab(pick(others.filter(tab => PREFABS.includes(tab.id))).id);
      }
      else if (since === "go") {
        await goToTab(pick(PROJECTS));
      }
      else if (since === "edit") {
        await goToTab(pick(PROJECTS.filter(project => project !== on)));
        useDocumentStore.getState().change("Set text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, text: `${round}` })) }));
      }
      else if (since === "read" && others.length > 0) {
        const tab = pick(others);

        // As the editor does with one that another window had for a while.
        await keepProject(tab.id);
        useTabsStore.getState().change(tab.id, { work: null });
      }

      await rest();
      await goToTab(on);
      useDocumentStore.getState().undo();
      await rest();

      for (const tab of useTabsStore.getState().tabs.filter(({ work }) => work === null)) {
        await goToTab(tab.id);
        await rest();
      }

      await goToTab(on);

      expect(await read(), where).toEqual(before);

      if (pick([true, false])) {
        useDocumentStore.getState().redo();
        await rest();

        expect(await read(), where).toEqual(after);
      }

      for (const tab of useTabsStore.getState().tabs) {
        const { future, past, present } = findWork(tab.id)!.document.history;

        expect([...past, present, ...future].every(step => dropLooseColors(step.state) === step.state), where).toBe(true);
      }
    }
  });
});
