import type { THelpKey } from "@satd/language";

import { getLanguage } from "@satd/language";
import { beforeEach, describe, expect, it, vi } from "vitest";
import help from "../../../../../packages/language/src/help/en.json" with { type: "json" };

import { useHelpStore } from "../../state/help.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { findCommand, runCommand } from "../commands/command.helper.ts";
import { HELP_ENTRIES } from "../consts/help-entry.const.ts";
import { HELP_WIDTH } from "../consts/help-panel.const.ts";
import { HELP_PAGES } from "../consts/help.const.ts";
import { HELP_STORAGE_KEY } from "../consts/storage.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EHelpBlock } from "../enums/help-block.enum.ts";
import { EHelpKind } from "../enums/help-kind.enum.ts";
import { findPointed, pointAt } from "./point.helper.ts";
import { getHelpRoom } from "./room.helper.ts";
import { findHelp } from "./search.helper.ts";
import { parseHelp } from "./storage.helper.ts";
import { readPieces, sayPiece, sayPlain } from "./text.helper.ts";



const KEYS = Object.keys(help) as ReadonlyArray<THelpKey>;

describe("what the help has to read", () => {
  it("should have a page for everything that is listed, and list everything there is a page for", () => {
    expect(Object.keys(HELP_PAGES)).toEqual(HELP_ENTRIES.map(({ id }) => id));
    expect(new Set(HELP_ENTRIES.map(({ title }) => title)).size).toBe(HELP_ENTRIES.length);
  });

  it("should have several steps with a name in each tutorial, and one page without in all else", () => {
    for (const { id, kind, minutes } of HELP_ENTRIES) {
      const pages = HELP_PAGES[id]!;

      expect(pages.length > 1, id).toBe(kind === EHelpKind.TUTORIAL);
      expect(pages.every(({ title }) => (title !== null) === (kind === EHelpKind.TUTORIAL)), id).toBe(true);
      expect(minutes !== undefined, id).toBe(kind === EHelpKind.TUTORIAL);
    }
  });

  it("should say each of its texts once, in their order", () => {
    const said = Object.values(HELP_PAGES).flat().flatMap(({ title, blocks }) => [
      ...title === null ? [] : [title],
      ...blocks.flatMap(block => block.kind === EHelpBlock.LIST ? block.items : block.kind === EHelpBlock.SAY || block.kind === EHelpBlock.NOTE ? [block.text] : []),
    ]);

    expect(said).toEqual(KEYS);
  });

  it("should call buttons what the editor calls them, and know every command whose shortcut it names", () => {
    for (const key of KEYS) {
      const pieces = readPieces(key);

      expect(pieces.map(sayPiece).join(""), key).not.toMatch(/\[\[|\]\]|[`{}]/);
      expect(pieces.filter(({ kind, value }) => kind === "keys" && findCommand(value as typeof ECommand.HELP) === undefined), key).toEqual([]);
    }
  });
});

describe("a text of the help", () => {
  it("should have the shortcut the user gave a command, and its name once it has none", () => {
    expect(sayPlain("groups.f")).toMatch(/^Ctrl\+F finds/);

    useSettingsStore.getState().setShortcuts({ [ECommand.FIND_LAYER]: [{ mod: true, alt: false, shift: true, key: "l" }] });

    expect(sayPlain("groups.f")).toMatch(/^Ctrl\+Shift\+L finds/);

    useSettingsStore.getState().setShortcuts({ [ECommand.FIND_LAYER]: [] });

    expect(sayPlain("groups.f")).toMatch(/^Find a layer finds/);
  });

  it("should have the limits of a server as the editor knows them", () => {
    expect(sayPlain("limits.a")).toContain("2,048 global ones");
    expect(sayPlain("limits.a")).toContain("256 per-player ones");
  });
});

describe("a search of the help", () => {
  /**
   * @description
   * List what is found
   *
   * @param query - What is searched for
   * @returns The ids
   */
  const find = (query: string): Array<string> => findHelp(query).map(({ id }) => id);

  it("should find what has every word, with what is called so first", () => {
    expect(find("letters")[0]).toBe("letters");
    expect(find("letters").length).toBeGreaterThan(2);
    expect(find("PALETTE  color")).toContain("colors");
    expect(find("SelectTextDraw")).toEqual(["clicks"]);
  });

  it("should find what a button is called, and nothing for what nothing says", () => {
    expect(find("repeat across zebra")).toEqual([]);
    expect(find("radial progress")).toContain("speedometer");
  });
});

describe("what the browser keeps of the help", () => {
  it("should be what was left open and how far somebody is, and leave out what is wrong in it", () => {
    expect(parseHelp(null)).toEqual({ isOpen: false, entry: null, steps: {}, done: [] });
    expect(parseHelp({ isOpen: true, entry: "nothing", steps: { shop: 2, speedometer: -1, other: 1, colors: "3" }, done: ["shop", 4, "gone"] })).toEqual({ isOpen: true, entry: null, steps: { shop: 2 }, done: ["shop"] });
  });

  it("should be kept as it changes, without what is searched for", () => {
    const { finish, goTo, open, search } = useHelpStore.getState();
    const read = (): unknown => JSON.parse(localStorage.getItem(HELP_STORAGE_KEY)!);

    open("shop");
    goTo("shop", 3);
    search("color");

    expect(read()).toEqual({ isOpen: true, entry: "shop", steps: { shop: 3 }, done: [] });

    finish("shop");
    finish("shop");

    expect(read()).toEqual({ isOpen: true, entry: null, steps: {}, done: ["shop"] });
  });
});

describe("the command of the help", () => {
  it("should open it where it was left, and close it", () => {
    useHelpStore.getState().open("groups");
    runCommand(ECommand.HELP);

    expect(useHelpStore.getState()).toMatchObject({ isOpen: false, entry: "groups" });

    runCommand(ECommand.HELP);

    expect(useHelpStore.getState()).toMatchObject({ isOpen: true, entry: "groups", isAsked: true });
  });

  it("should take room from the panels at the other side only where the help stands beside the stage", () => {
    vi.stubGlobal("innerWidth", 1280);
    useHelpStore.getState().close();

    expect(getHelpRoom()).toBe(0);

    useHelpStore.getState().open();

    expect(getHelpRoom()).toBe(HELP_WIDTH);

    vi.stubGlobal("innerWidth", 1000);

    expect(getHelpRoom()).toBe(0);

    vi.unstubAllGlobals();
  });
});

describe("what the help points at", () => {
  beforeEach(() => {
    document.body.innerHTML = "<div data-panel='side'><section><h3>Text</h3><div data-slot='property-row' id='text'><span>Color</span></div></section><section><h3>Box</h3><div data-slot='property-row' id='box-color'><span>Color</span></div></section><div data-slot='property-row' id='row'><span>Full</span></div></div><button data-tool='box' id='hidden'></button><button data-tool='box' id='box'></button>";
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return new DOMRect(0, 0, this.id === "hidden" ? 0 : 20, 20);
    });
    Element.prototype.scrollIntoView = () => {};
  });

  it("should be the one that shows, and the row of a field by what that is called", () => {
    expect(getLanguage()).toBe("en");
    expect(findPointed({ find: "[data-tool=box]" })?.id).toBe("box");
    expect(findPointed({ field: "pieceFields.full" })?.id).toBe("row");
    expect(findPointed({ field: "common.color" })?.id).toBe("text");
    expect(findPointed({ field: "common.color", under: "common.box" })?.id).toBe("box-color");
    expect(findPointed({ field: "common.scope" })).toBeNull();
  });

  it("should be said not to be there yet where it is not", () => {
    const { stop, toasts } = recordToasts();

    pointAt({ field: "common.scope" });

    expect(useHelpStore.getState().pointed).toBeNull();
    expect(JSON.stringify(toasts)).toContain("It is not there yet.");

    pointAt({ find: "[data-tool=box]" });
    stop();

    expect(useHelpStore.getState().pointed).toEqual({ find: "[data-tool=box]" });
  });
});
