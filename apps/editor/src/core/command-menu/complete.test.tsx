import type { JSX } from "react";

import type { IMenuItem } from "../types/menu.type.ts";

import { isObject } from "@eoussama/core";
import { EFont } from "@satd/model";
import { cleanup, render } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import PawnOptions from "../../components/export/pawn-options/PawnOptions.tsx";
import PlayBar from "../../components/play/play-bar/PlayBar.tsx";
import DocumentProperties from "../../components/properties/document-properties/DocumentProperties.tsx";
import SelectionProperties from "../../components/properties/selection-properties/SelectionProperties.tsx";
import CanvasSettings from "../../components/settings/canvas-settings/CanvasSettings.tsx";
import EditorSettings from "../../components/settings/editor-settings/EditorSettings.tsx";
import { TooltipProvider } from "../../components/ui/tooltip.tsx";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { fillDocument, readTextDraw, toRows } from "../../test/menu.ts";
import { keepPalettes, SHOP } from "../../test/palettes.ts";
import { editCopies } from "../../test/prefabs.ts";
import { editPrefabAlone, makeCard } from "../../test/settings.ts";
import { BACKGROUND_OPTIONS } from "../consts/background.const.ts";
import { COMMANDS } from "../consts/commands.const.ts";
import { DEFAULT_PAWN_SETTINGS, DEFAULT_PICTURE_SETTINGS } from "../consts/export.const.ts";
import { COLOR_FIELDS, TOGGLE_FIELDS } from "../consts/fields.const.ts";
import { NUMBER_FIELDS } from "../consts/number-fields.const.ts";
import { FONT_OPTIONS } from "../consts/options.const.ts";
import { REFERENCE_LINKS } from "../consts/reference.const.ts";
import { SCENES } from "../consts/scene.const.ts";
import { SETTINGS_SECTIONS } from "../consts/settings-section.const.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { EProperty } from "../enums/property.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { toPropertyControls } from "./property.helper.ts";
import { listOwnItems, ROOT_PAGE } from "./root.helper.ts";



/*
 * The command menu has everything the editor does and sets. This is where that is held to: it goes through what the editor has
 * and fails for whatever of it cannot be reached from the menu, with where to add it.
 * CONTRIBUTING.md says how something gets into the menu.
 */

/**
 * @description
 * Tell which of some ids the menu has no row for
 *
 * @param ids - The ids
 * @returns The ones that are missing
 */
function findMissing(ids: ReadonlyArray<string>): ReadonlyArray<string> {
  const known = new Set(listOwnItems().map(item => item.id));

  return ids.filter(id => !known.has(id));
}

/**
 * @description
 * List where each value of the settings is kept, such as "canvas.nudge"
 *
 * @param value - The settings, or a part of them
 * @param path - Where the part is kept
 * @returns The place of each value
 */
function listPaths(value: unknown, path: string = ""): ReadonlyArray<string> {
  // The size of a screen is one value to whoever sets it, and so is what lies behind it.
  return isObject(value) && !("width" in value && "height" in value) && !("kind" in value)
    ? Object.entries(value).flatMap(([key, part]) => listPaths(part, path === "" ? key : `${path}.${key}`))
    : [path];
}

/**
 * @description
 * Read what the rows of a part of the editor are called, as they show
 *
 * @param part - The part
 * @param selector - What finds the name of each row
 * @returns The names
 */
function readLabels(part: JSX.Element, selector: string): ReadonlyArray<string> {
  const { container } = render(<TooltipProvider>{part}</TooltipProvider>);
  const labels = Array.from(container.querySelectorAll(selector), element => element.textContent.trim());

  cleanup();

  return labels.filter(label => label !== "");
}

/**
 * @description
 * Find the names that are no title of any row of the menu
 *
 * @param labels - The names
 * @param group - The group the rows are in
 * @returns The ones the menu calls otherwise, or does not have
 */
function findUntitled(labels: ReadonlyArray<string>, ...group: ReadonlyArray<IMenuItem["group"]>): ReadonlyArray<string> {
  const titles = new Set(listOwnItems().filter(item => group.includes(item.group)).map(item => item.title));

  return labels.filter(label => !titles.has(label));
}

describe("everything the editor does and sets, in the command menu", () => {
  it("should have every command, and a way to change the shortcut of each", () => {
    const commands = COMMANDS.filter(command => command.id !== ECommand.COMMAND_MENU).map(command => `command:${command.id}`);

    expect(findMissing(commands), "a command is listed by itself once it is in core/consts/commands.const.ts").toEqual([]);
    expect(findMissing(COMMANDS.map(command => `shortcut:${command.id}`))).toEqual([]);
  });

  it("should have every setting that is kept", () => {
    // The shortcuts are the user's own, and have rows of their own. A panel is opened and closed by its command, and so is a half of the side panel.
    const { version: _version, shortcuts: _shortcuts, panels, halves: _halves, ...rest } = DEFAULT_SETTINGS;
    const widths = Object.keys(panels).map(panel => `setting:panels.${panel}.width`);

    expect(findMissing([...listPaths(rest).map(path => `setting:${path}`), ...widths, "setting:halves.share", "setting:editor.background-color", "settings:new-picture"]), "add these to core/command-menu/setting.helper.ts").toEqual([]);
    expect(findMissing([...Object.values(EPanel), ...Object.values(EHalf)].map(panel => `command:view.toggle-${panel}`))).toEqual([]);
  });

  it("should call every setting what the settings call it", () => {
    const labels = [CanvasSettings, EditorSettings].flatMap(Section => readLabels(<Section />, "[data-slot=setting-row] span:first-child > span:first-child, [data-slot=setting-row] > div:first-child > span:first-child"));

    expect(labels.length).toBeGreaterThan(15);
    expect(findUntitled(labels, EMenuGroup.SETTINGS), "the command menu calls these something else, or does not have them: core/command-menu/setting.helper.ts").toEqual([]);
  });

  it("should have every section of the settings", () => {
    expect(findMissing(SETTINGS_SECTIONS.map(([section]) => `section:${section}`))).toEqual([]);
  });

  it("should have every option of the view and every kind of background", () => {
    expect(findMissing(Object.values(EViewOption).map(option => `setting:view.${option}`))).toEqual([]);
    expect(findMissing(BACKGROUND_OPTIONS.map(option => `view:background=${option.value}`)), "add its words to core/command-menu/view.helper.ts").toEqual([]);
    expect(findMissing(SCENES.map(scene => `view:background=scene:${scene.name}`))).toEqual([]);
    expect(findMissing(["view:screen", "view:zoom", "view:background", "view:background-color", "view:background-picture"])).toEqual([]);
  });

  it("should have everything that is set in the preview, by the name it has there", () => {
    const labels = readLabels(<PlayBar />, "label, [data-slot=play-switches] > :last-child");

    expect(labels).toEqual(["HUD", "Chat", "Selecting", "Click areas", "Hover color"]);
    expect(findUntitled(labels, EMenuGroup.VIEW, EMenuGroup.COMMANDS), "add these to core/command-menu/play.helper.ts").toEqual([]);
    expect(findMissing(["view:copy-select"])).toEqual([]);
  });

  it("should have every option of the exports", () => {
    expect(findMissing(Object.keys(DEFAULT_PAWN_SETTINGS).map(option => `export:pawn.${option}`)), "add these to core/command-menu/export.helper.ts").toEqual([]);
    expect(findMissing(["export:reach", "export:area"])).toEqual([]);
    expect(findMissing(Object.keys(DEFAULT_PICTURE_SETTINGS).map(option => `export:picture.${option}`)), "add these to core/command-menu/export.helper.ts").toEqual([]);
  });

  it("should call every option of the code what the dialog calls it", () => {
    useExportStore.getState().setPawn({ functions: true });

    const { settings } = useExportStore.getState();
    const labels = readLabels(<PawnOptions settings={settings.pawn} imported scripted grouped painted onChange={() => {}} />, "[data-slot=option-row] span:first-child");

    expect(labels.length).toBeGreaterThan(3);
    expect(findUntitled(labels, EMenuGroup.EXPORT)).toEqual([]);
  });

  describe("the properties", () => {
    beforeEach(() => useSettingsStore.getState().setEditor({ showIgnored: true }));

    it("should each have something that sets it", () => {
      const controls = toPropertyControls();

      expect(Object.values(EProperty).filter(property => controls[property].length === 0), "add these to core/command-menu/property.helper.ts").toEqual([]);
    });

    it.each([
      ["a text", { text: "120" }],
      ["a sprite", { font: EFont.SPRITE, text: "hud:arrow" }],
      ["a model preview", { font: EFont.PREVIEW, preview: { model: 411 } }],
    ])("should have every field the properties have for %s, under its name", (_, init) => {
      fillDocument({ id: "It", ...init });

      const { container } = render(<TooltipProvider><SelectionProperties textdraws={[readTextDraw()]} /></TooltipProvider>);
      const names = Array.from(container.querySelectorAll("input[aria-label], textarea[aria-label], [role=combobox][aria-label], [role=switch][aria-label]"), element => element.getAttribute("aria-label") ?? "");
      const words = listOwnItems().filter(item => item.group === EMenuGroup.PROPERTIES).flatMap(item => [item.title, ...item.words?.split(", ") ?? []]).map(name => name.toLowerCase());

      // A field that is called by two names, such as "Right edge, text size X", is found by each of them.
      expect(names.length).toBeGreaterThan(8);
      expect(names.filter(name => !name.toLowerCase().split(", ").every(part => words.includes(part))), "the command menu has nothing under these names: core/command-menu/property.helper.ts").toEqual([]);
    });

    it("should have every number, color and switch the properties are made of", () => {
      fillDocument({ id: "It" });

      const words = listOwnItems().filter(item => item.group === EMenuGroup.PROPERTIES).flatMap(item => [item.title, ...item.words?.split(", ") ?? []]).map(name => name.toLowerCase());
      const fields = [...Object.values(NUMBER_FIELDS), ...Object.values(COLOR_FIELDS), ...Object.values(TOGGLE_FIELDS)].map(field => field.title.toLowerCase());

      expect(fields.filter(field => !words.includes(field))).toEqual([]);
      expect(findMissing(FONT_OPTIONS.map(option => `property:font=${option.value}`))).toEqual([]);
    });
  });

  it("should have everything the properties have for the document", () => {
    const labels = readLabels(<DocumentProperties />, "[data-slot=property-row] > :first-child");
    const words = listOwnItems().flatMap(item => [item.title, ...item.words?.split(", ") ?? []]).map(name => name.toLowerCase());
    // These only say something, and set nothing.
    const said = ["Global", "Per-player", "Texture slots", "Shape"];

    expect(labels.length).toBeGreaterThan(8);
    expect(labels.filter(label => !said.includes(label)).filter(label => !words.some(word => word.includes(label.toLowerCase())))).toEqual([]);
  });

  it("should have every color of the palettes there are, by its name", () => {
    keepPalettes(SHOP);

    const found = SHOP.colors.map(({ name }) => toRows(ROOT_PAGE.list(name)).some(row => row.title === name && row.place === SHOP.name));

    expect(found, "the colors of the palettes are listed in core/command-menu/palette.helper.ts").toEqual([true, true]);
  });

  it("should have every setting of a prefab, by the name it has on the tab of the prefab and on a copy", () => {
    const card = makeCard();
    const names = card.document.settings?.map(({ name }) => name) ?? [];

    /**
     * @description
     * List the settings the menu finds by their names
     *
     * @param place - Where it says they are
     * @returns The names
     */
    const list = (place: string): ReadonlyArray<string> => names.filter(name => toRows(ROOT_PAGE.list(name)).some(row => row.title === name && row.place === place));

    editPrefabAlone(card);
    expect(list("Settings of this prefab"), "the settings of prefabs are listed in core/command-menu/given.helper.ts").toEqual(names);

    useProjectStore.setState({ prefab: null });
    editCopies(nest("other"), card, 0);
    selectUnits([toGroupUnit("Card")]);
    expect(list("Copy of Card")).toEqual(names);
  });

  it("should have every page the editor leads to", () => {
    expect(REFERENCE_LINKS.map(link => link.title).filter(title => !listOwnItems().some(item => item.title === title))).toEqual([]);
  });

  it("should have no two rows with one id, which is what is kept of what was used last", () => {
    const ids = listOwnItems().map(item => item.id);

    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it("should find every row by typing just what it is called", () => {
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 700 });
    fillDocument({ id: "It" });

    const lost = listOwnItems().filter((item) => {
      const typed = item.sought ?? item.title;
      const { sections } = ROOT_PAGE.list(typed);
      const rows = toRows({ sections, note: null });
      const isThere = (row: IMenuItem): boolean => row.id === item.id || (item.twin !== undefined && row.twin === item.twin);

      // What a group has more of than fits is one level down.
      return !rows.some(row => isThere(row) || (row.id === `more:${item.group}` && toRows(row.open?.().list(typed) ?? { sections: [], note: null }).some(isThere)));
    });

    expect(lost.map(item => item.id)).toEqual([]);
  });
});
