import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { invariant } from "@eoussama/core";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { usePaletteListStore } from "../../state/palette-list.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { GILDED, openPainted, regild } from "../../test/palettes.ts";
import { explainCommand } from "../command-menu/reason.helper.ts";
import { COMMANDS } from "../consts/commands.const.ts";
import { PALETTE_SECTION_PART } from "../consts/part.const.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";



/**
 * @description
 * Find a command of the registry
 *
 * @param id - Its id
 * @returns The command
 */
function findCommand(id: TCommand): ICommand {
  const command = COMMANDS.find(other => other.id === id);

  invariant(command, `There is no command ${id}`);

  return command;
}

describe("the commands of the palettes", () => {
  beforeAll(async () => {
    await PALETTE_SECTION_PART.load();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    usePaletteStore.setState({ palettes: [] });
    usePaletteListStore.setState({ opened: new Set(), renaming: null, page: null });
    usePropertiesStore.getState().answer();
    openPainted([{ id: "Title", ...GILDED }, { id: "Price", color: 0x5FD3A1FF }]);
    useDocumentStore.getState().select(["Title"]);
  });

  it("should need nothing to be selected, and have no shortcut", () => {
    const commands = [ECommand.PALETTES, ECommand.NEW_PALETTE, ECommand.COLLECT_PALETTE, ECommand.TAKE_PALETTES].map(findCommand);

    useDocumentStore.getState().select([]);
    expect(commands.map(({ shortcuts }) => shortcuts.length)).toEqual([0, 0, 0, 0]);
    expect(commands.map(command => command.isAvailable())).toEqual([true, true, true, false]);
  });

  it("should go to the palettes from a side panel that is closed, with nothing selected, no guide either", () => {
    useSettingsStore.getState().togglePanel(EPanel.SIDE);
    useGuideStore.getState().select("guide");
    findCommand(ECommand.PALETTES).run();

    expect(useDocumentStore.getState().selection).toEqual([]);
    expect(useGuideStore.getState().selected).toBeNull();
    expect(useSettingsStore.getState().settings.panels[EPanel.SIDE].collapsed).toBe(false);
    expect(usePropertiesStore.getState().asked).toBe(EAsk.PALETTES);
  });

  it("should make an empty palette there, whose name is asked for", () => {
    findCommand(ECommand.NEW_PALETTE).run();

    const made = usePaletteStore.getState().palettes.at(-1);

    expect(made).toMatchObject({ name: "Palette 1", colors: [] });
    expect(usePaletteListStore.getState().renaming?.id).toBe(made?.id);
    expect(usePropertiesStore.getState().asked).toBe(EAsk.PALETTES);
  });

  it("should make one of the colors of the project, and say where that has none", () => {
    const command = findCommand(ECommand.COLLECT_PALETTE);

    command.run();
    expect(usePaletteStore.getState().palettes.at(-1)).toMatchObject({ name: "Weapon shop", colors: [{ color: 0x5FD3A1FF }] });
    expect(command.isAvailable()).toBe(false);
    expect(explainCommand(command)).toBe("No colors of its own yet");
  });

  it("should bring the project to the palettes of the browser while any is other, and say why not where none is", () => {
    const command = findCommand(ECommand.TAKE_PALETTES);

    expect(explainCommand(command)).toBe("It has the colors of this browser");
    usePaletteStore.getState().put("shop", regild(0x00FF00FF));
    expect(command.isAvailable()).toBe(true);
    command.run();
    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.color).toBe(0x00FF00FF);
    expect(command.isAvailable()).toBe(false);

    openPainted([{ id: "Title" }], []);
    expect(explainCommand(command)).toBe("The project uses no palette");
  });
});
