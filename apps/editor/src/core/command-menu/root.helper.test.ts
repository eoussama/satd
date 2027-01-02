import { DEFAULT_TEXTDRAW, EFont } from "@satd/model";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useMenuStore } from "../../state/menu.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { useWordsStore } from "../../state/words.state.ts";
import { fillDocument, findRow, readTextDraw, toRows } from "../../test/menu.ts";
import { MENU_GROUP_LIMITS } from "../consts/menu.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { showStart } from "../project/session.helper.ts";
import { listOwnItems, ROOT_PAGE, subscribeToMenu } from "./root.helper.ts";



/**
 * @description
 * List the titles the menu has for what is typed
 *
 * @param text - What is typed
 * @returns The titles, in order
 */
function titles(text: string): ReadonlyArray<string> {
  return toRows(ROOT_PAGE.list(text)).map(row => row.title);
}

/**
 * @description
 * Tell what the menu has first for what is typed
 *
 * @param text - What is typed
 * @returns The id of the first row
 */
function first(text: string): string | undefined {
  return toRows(ROOT_PAGE.list(text))[0]?.id;
}

describe("the first level of the command menu", () => {
  describe("with nothing typed", () => {
    it("should have what one starts with, and the lists to look through", () => {
      const { sections } = ROOT_PAGE.list("");

      expect(sections.map(section => section.title)).toEqual(["To start with", "Look through"]);
      expect(sections[0]?.rows.map(row => row.title)).toEqual(["New text", "New box", "New sprite", "Resolution", "Background"]);
    });

    it("should have what was used last on top, and not twice", () => {
      ["command:document.new-box", "view:screen", "model:411"].forEach(useMenuStore.getState().use);

      const [used, suggested] = ROOT_PAGE.list("").sections;

      expect(used?.title).toBe("Used last");
      expect(used?.rows.map(row => row.title)).toEqual(["Infernus (411)", "Resolution", "New box"]);
      expect(suggested?.rows.map(row => row.title)).toEqual(["New text", "New sprite", "Background"]);
    });

    it("should have a list that was used last on top alone", () => {
      ["list:issues", "list:textdraws"].forEach(useMenuStore.getState().use);

      expect(titles("").slice(0, 2)).toEqual(["TextDraws", "Issues"]);
      expect(titles("").filter(title => title === "Issues")).toHaveLength(1);
    });

    it("should leave out what was used and is gone, or cannot be done now", () => {
      ["command:edit.cut", "project:open:gone", "command:document.new-box"].forEach(useMenuStore.getState().use);

      expect(ROOT_PAGE.list("").sections[0]?.rows.map(row => row.title)).toEqual(["New box"]);
    });

    it.each([
      [{ text: "120" }, ["Text", "Font", "Color", "Letter size", "Position"]],
      [{ text: "_", useBox: true }, ["Box color", "Text size", "Letter size", "Position"]],
      [{ font: EFont.SPRITE, text: "hud:arrow" }, ["Texture", "Color", "Text size", "Position"]],
      [{ font: EFont.PREVIEW }, ["Model", "Ready view", "Rotation", "Text size", "Position"]],
    ])("should have what is set the most of what is selected, %j", (init, properties) => {
      fillDocument({ id: "Speedo", ...init });

      const [section] = ROOT_PAGE.list("").sections;

      expect(section?.title).toBe("Speedo");
      expect(section?.rows.map(row => row.title)).toEqual(properties);
    });

    it("should have what arranges several", () => {
      fillDocument({ id: "One" }, { id: "Two" });

      expect(ROOT_PAGE.list("").sections[0]?.title).toBe("2 TextDraws");
      expect(titles("")).toEqual(expect.arrayContaining(["Align left", "Color"]));
    });
  });

  describe("what is found", () => {
    it.each([
      ["undo", "command:edit.undo"],
      ["export pawn", "command:file.export-pawn"],
      ["pawn export", "command:file.export-pawn"],
      ["wallpaper", "view:background"],
      ["bckgrnd color", "view:background-color"],
      ["color", "command:tool.color"],
      ["preferences", "command:file.settings"],
      ["resolution", "view:screen"],
      ["aspect ratio", "view:screen"],
      ["snap to the grid", "setting:canvas.snapTargets.grid"],
      ["mouse wheel", "setting:canvas.wheel"],
      ["infernus", "model:411"],
      ["infrenus", "model:411"],
      ["ld_beat:chit", "sprite:LD_BEAT:chit"],
      ["samp", "command:file.export-pawn"],
      ["checkerboard", "view:background=checkerboard"],
      ["white", "view:background=white"],
      ["background", "view:background"],
      ["default background", "setting:editor.background"],
      ["background color of new projects", "setting:editor.background-color"],
      ["picture for new projects", "settings:new-picture"],
      ["shortcut of redo", "shortcut:edit.redo"],
      ["github", "help:repository"],
      ["desktop app", "command:file.install"],
      ["storage", "list:game"],
      ["1080p", "view:screen=1920 1080"],
      ["full hd", "view:screen=1920 1080"],
      ["4k", "view:screen=3840 2160"],
      ["resolution 720p", "view:screen=1280 720"],
      ["docs", "list:help"],
      ["save as", "command:file.save-as"],
      ["hover", "view:hover-color"],
      ["play", "command:view.preview"],
      ["preview", "command:view.preview"],
      ["text panel", "setting:editor.sheetTab"],
      ["distribute", "command:arrange.distribute-horizontally"],
      ["flip", "command:arrange.flip-horizontally"],
    ])("should have %s first among everything", (text, id) => {
      expect(first(text)).toBe(id);
    });

    it("should have a command before a model that happens to be called as it is", () => {
      fillDocument({ id: "Icon", font: EFont.SPRITE, text: "hud:arrow" });

      expect(first("mirror")).toBe("command:arrange.flip-horizontally");
      expect(toRows(ROOT_PAGE.list("mirror")).map(row => row.id)).toContain("model:19159");
    });

    it.each([
      ["size", "property:text-size"],
      ["width", "property:text-size"],
      ["move", "property:position"],
      ["center horizontally", "command:arrange.align-center"],
      ["center vertically", "command:arrange.align-middle"],
      ["z order", "command:arrange.bring-forward"],
      ["box background", "property:box-color"],
      ["integers", "setting:canvas.round"],
      ["right panel", "command:view.toggle-side"],
      ["sidebar", "command:view.toggle-side"],
      ["inspector", "command:view.toggle-properties"],
    ])("should have %s first while a TextDraw is selected", (text, id) => {
      fillDocument({ id: "Speedo", useBox: true }, { id: "Tacho" });

      expect(first(text)).toBe(id);
    });

    it("should have what goes by a name before a value of what only begins so", () => {
      fillDocument({ id: "Car", font: EFont.PREVIEW, preview: { model: 411 } });

      expect(titles("vehicle color").slice(0, 2)).toEqual(["Vehicle color 1", "Vehicle color 2"]);
    });

    it("should be the same for the same letters, each time", () => {
      expect(titles("s")).toEqual(titles("s"));
      expect(titles("color")).toEqual(titles("color"));
    });

    it("should be under the names of the groups, the one with the best answer first", () => {
      expect(ROOT_PAGE.list("grid").sections.map(section => section.title).slice(0, 2)).toEqual(["Commands", "Settings"]);
      expect(ROOT_PAGE.list("nudge").sections[0]?.rows[0]?.title).toBe("Nudge");
    });

    it("should have no row twice, whatever is typed", () => {
      fillDocument({ id: "Speedo" });

      const typed = ["", "a", "e", "s", "co", "text", "color", "x 320", "120", "#FF0000", "text 120", "font 2", "tree", "zzzz", "resolution 1366", "show", "samp"];

      expect(typed.filter((text) => {
        const ids = toRows(ROOT_PAGE.list(text)).map(row => row.id);

        return new Set(ids).size !== ids.length;
      })).toEqual([]);
    });

    it("should have no two rows that do the same, and each found by its own name", () => {
      expect(titles("grid")).toContain("Grid");
      expect(titles("grid")).not.toContain("Show the grid");
      expect(titles("show the grid")).toContain("Show the grid");
      expect(titles("show the grid")).not.toContain("Grid");
    });

    it("should say over a model that it is added, where one that is selected keeps its own", () => {
      fillDocument({ id: "card", font: EFont.PREVIEW });
      useDocumentStore.getState().select(["card"]);

      const section = ROOT_PAGE.list("cheetah").sections.find(({ rows }) => rows[0]?.id === "model:415");

      expect(section?.title).toBe("Add a model preview");
      section?.rows[0]?.run?.();
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
    });

    it("should offer a model or a texture for what is selected first, while that is of nothing else, and set it on all of it", () => {
      fillDocument({ id: "card", font: EFont.PREVIEW }, { id: "other", font: EFont.PREVIEW }, { id: "icon", font: EFont.SPRITE, text: "hud:radardisc" }, { id: "title" });
      useDocumentStore.getState().select(["card"]);

      const [change, add] = ROOT_PAGE.list("cheetah").sections;

      expect([change?.title, add?.title]).toEqual(["Change the model of card", "Add a model preview"]);
      expect([change?.rows[0]?.title, change?.rows[0]?.noted]).toEqual(["Cheetah (415)", "property:model"]);

      useDocumentStore.getState().select(["card", "other"]);

      const [several] = ROOT_PAGE.list("cheetah").sections;

      expect(several?.title).toBe("Change the model of 2 TextDraws");
      several?.rows[0]?.run?.();
      expect([readTextDraw("card").preview.model, readTextDraw("other").preview.model]).toEqual([415, 415]);
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(4);

      useDocumentStore.getState().select(["icon"]);

      const [sprite] = ROOT_PAGE.list("radar_race").sections;

      expect(sprite?.title).toBe("Change the sprite of icon");
      sprite?.rows[0]?.run?.();
      expect(readTextDraw("icon").text).toBe("hud:radar_race");

      // A sprite has no model, and a text neither.
      for (const selection of [["icon"], ["card", "title"], []]) {
        useDocumentStore.getState().select(selection);

        const heads = ROOT_PAGE.list("cheetah").sections.map(({ title }) => title);

        expect(heads).toContain("Add a model preview");
        expect(heads.filter(title => title?.startsWith("Change") === true)).toEqual([]);
      }
    });

    it("should offer it for what is selected before the TextDraws that show it already, and after one that is called so", () => {
      fillDocument({ id: "card", font: EFont.PREVIEW }, { id: "other", font: EFont.PREVIEW, preview: { ...DEFAULT_TEXTDRAW.preview, model: 415 } });
      useDocumentStore.getState().select(["card"]);

      expect(ROOT_PAGE.list("cheetah").sections.map(({ title }) => title)).toEqual(["Change the model of card", "TextDraws", "Add a model preview"]);
      expect(first("cheetah")).toBe("property:model=415");

      useDocumentStore.getState().select([]);
      expect(first("cheetah")).toBe("textdraw:other");

      fillDocument({ id: "card", font: EFont.PREVIEW }, { id: "cheetah", font: EFont.PREVIEW });
      useDocumentStore.getState().select(["card"]);
      expect(first("cheetah")).toBe("textdraw:cheetah");
    });

    it("should have all the models for what is selected one level down, where the model is set, and none twice", () => {
      fillDocument({ id: "card", font: EFont.PREVIEW });
      useDocumentStore.getState().select(["card"]);

      const more = ROOT_PAGE.list("road").sections.find(({ title }) => title === "Change the model of card")?.rows.at(-1);
      const page = more?.open?.();

      expect(page).toMatchObject({ id: "property:model", start: "road" });
      expect(`Show all ${toRows(page?.list("road") ?? { sections: [], note: null }).length}`).toBe(more?.title);

      for (const text of ["model road", "model 415", "cheetah", "415"]) {
        const ids = toRows(ROOT_PAGE.list(text)).map(row => row.id);

        expect(new Set(ids).size).toBe(ids.length);
      }
    });

    it("should have a few of a group, with all of them one level down", () => {
      const listing = ROOT_PAGE.list("road");
      const section = listing.sections.find(({ title }) => title === "Add a model preview");
      const more = section?.rows.at(-1);

      expect(section?.rows).toHaveLength((listing.sections[0] === section ? MENU_GROUP_LIMITS.first : MENU_GROUP_LIMITS.other) + 1);
      expect(more?.title).toMatch(/^Show all \d+$/);

      const page = more?.open?.();

      expect(page).toMatchObject({ title: "Models", start: "road" });
      expect(`Show all ${toRows(page?.list("road") ?? { sections: [], note: null }).length}`).toBe(more?.title);
    });

    it("should have TextDraws by their names and by what they show, and projects by theirs", () => {
      fillDocument({ id: "Speedo", text: "120 km/h" });
      useProjectStore.getState().list([{ id: "other", name: "Login screen", count: 12, updatedAt: 0 }]);

      expect(first("speedo")).toBe("textdraw:Speedo");
      expect(first("km/h")).toBe("textdraw:Speedo");
      expect(first("login")).toBe("project:open:other");
    });

    it("should have what cannot be done now, last, with why", () => {
      const rows = toRows(ROOT_PAGE.list("delete"));

      expect(rows.map(row => row.id).slice(0, 2)).toEqual(["project:delete", "command:edit.delete"]);
      expect(rows[1]?.problem).toBe("Nothing is selected");
    });

    it("should say that there is nothing, with what comes nearest, or the lists where nothing does", () => {
      expect(ROOT_PAGE.list("rezolushun")).toMatchObject({ note: "Nothing is called “rezolushun”. The nearest:", isNear: true });
      expect(titles("rezolushun")[0]).toBe("Resolution");
      expect(ROOT_PAGE.list("qwxz").sections[0]?.title).toBe("Look through");
    });
  });

  describe("a value that is typed", () => {
    beforeEach(() => useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 700 }));

    it("should be known by itself where it can be of nothing else", () => {
      expect(titles("1366x768")).toEqual(["Resolution: 1366 × 768"]);
      expect(titles("150%")).toEqual(["Zoom: 150%"]);
      expect(titles("#FF0000")[0]).toBe("Background color: 0xFF0000FF");

      fillDocument({ id: "Speedo" });

      expect(toRows(ROOT_PAGE.list("#FF0000")).map(row => [row.title, row.place]).slice(0, 2)).toEqual([["Color: 0xFF0000FF", "Properties"], ["Background color: 0xFF0000FF", "Properties"]]);
    });

    it.each([
      ["x 320", "Position X: 320"],
      ["position 320 240", "Position: 320, 240"],
      ["letter size 0.3 1.5", "Letter size: 0.3, 1.5"],
      ["font pricedown", "Font: 3 · Pricedown"],
      ["color #F2C14E", "Color: 0xF2C14EFF"],
      ["colour red", "Color: 0xFF0000FF"],
      ["outline 2", "Outline: 2"],
      ["text Hello  World", "Text: Hello  World"],
      ["text 120", "Text: 120"],
      ["text ~r~120", "Text: ~r~120"],
      ["name Tacho", "Name: Tacho"],
      ["selectable on", "Players can click it: On"],
      ["players can click it off", "Players can click it: Off"],
      ["proportional off", "Proportional: Off"],
      ["proportional on", "Proportional: On"],
      ["even letter widths on", "Even letter widths: On"],
      ["monospace on", "Even letter widths: On"],
      ["to each other", "Align to the screen"],
      ["zoom 150", "Zoom: 150%"],
      ["grid size 16", "Grid size: 16 units"],
      ["background checkerboard", "Background: Checkerboard"],
      ["server samp", "Server: SA-MP"],
    ])("should be read after the name of what it is for, as %s", (text, title) => {
      fillDocument({ id: "Speedo" });

      expect(titles(text)[0]).toBe(title);
    });

    it("should be the number of a model no list has, as the picker takes one", () => {
      fillDocument({ id: "Car", font: EFont.PREVIEW });

      const model = toRows(ROOT_PAGE.list("model 19999")).find(row => (row.problem ?? null) === null);

      model?.run?.();

      expect(readTextDraw().preview.model).toBe(19999);
    });

    it("should be set", () => {
      fillDocument({ id: "Speedo" });
      toRows(ROOT_PAGE.list("x 320"))[0]?.run?.();

      expect(readTextDraw().position.x).toBe(320);
    });

    it("should not take the place of what is called just that", () => {
      fillDocument({ id: "Speedo" }, { id: "Tacho" });

      expect(first("align center")).toBe(`command:${ECommand.ALIGN_CENTER}`);
      expect(first("text size")).toBe("property:text-size");
      expect(first("text color")).toBe("property:color");
    });
  });

  describe("its lists", () => {
    it("should have headings by where things are, and say so when they have nothing", () => {
      const lists = toRows(ROOT_PAGE.list(""));
      const open = (id: string): ReturnType<typeof ROOT_PAGE.list> | undefined => findRow(lists, id).open?.().list("");

      expect(open("list:commands")?.sections.map(section => section.title)).toEqual(expect.arrayContaining(["File", "Edit", "Arrange", "View"]));
      expect(open("list:settings")?.sections.map(section => section.title)).toEqual(expect.arrayContaining(["Settings, Canvas", "Settings, Editor"]));
      expect(open("list:textdraws")).toEqual({ sections: [], note: "The document has no TextDraw yet." });
      expect(open("list:properties")?.note).toContain("Nothing is selected");
    });
  });

  it("should know whether words of a text are selected as it is asked, and be told once some are", () => {
    const color = (): string | null | undefined => findRow(toRows(ROOT_PAGE.list("color the selected words")), `command:${ECommand.COLOR_WORDS}`).problem;
    const listener = vi.fn();
    const stop = subscribeToMenu(listener);
    const goTo = vi.fn();

    expect(color()).toBe("No words of a text are selected");

    useWordsStore.getState().offer(goTo);
    expect(listener).toHaveBeenCalledOnce();
    expect(color()).toBeNull();

    // The menu is on its way out by then, and its rows stay as they are.
    useWordsStore.getState().retract(goTo);
    expect(listener).toHaveBeenCalledOnce();
    expect(color()).toBe("No words of a text are selected");
    stop();
  });

  it("should be told of a change of anything it lists, and of no value that only shows", () => {
    const listener = vi.fn();
    const stop = subscribeToMenu(listener);

    useViewStore.getState().setGridSize(32);

    expect(listener).toHaveBeenCalled();

    listener.mockClear();
    stop();
    useDocumentStore.getState().select([]);
    useViewStore.getState().setGridSize(16);

    expect(listener).not.toHaveBeenCalled();
  });

  describe("while the start page shows", () => {
    it("should change nothing of the project under it, which is none yet", () => {
      showStart("one");

      const free = listOwnItems().filter(({ id, problem }) => (problem ?? null) === null && !/^(?:help|list|prefab|section|setting|settings|shortcut|storage|tab):/.test(id)).map(({ id }) => id);

      expect(free.toSorted()).toEqual([
        ...["command:edit.paste", "command:file.copy-guide", "command:file.import-pawn", "command:file.new", "command:file.open", "command:file.settings"],
        ...["command:view.help", "command:view.next-area", "command:view.pin-tab", "command:view.previous-area", "command:view.theme-auto", "command:view.theme-dark", "command:view.theme-light"],
        ...["game:choose-files", "project:script", "view:click-areas", "view:copy-select", "view:hud", "view:selecting"],
      ]);
    });
  });
});
