import type { TCommand } from "../enums/command.enum.ts";

import { EHudPart } from "@satd/hud";
import { describe, expect, it } from "vitest";
import { useSettingsStore } from "../../state/settings.state.ts";
import { HUD_OFFERS } from "../consts/hud.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { runCommand } from "./command.helper.ts";
import { HUD_COMMANDS } from "./hud.command.ts";



/**
 * @description
 * List the parts that show
 *
 * @returns The parts
 */
function listShown(): ReadonlyArray<string> {
  return Object.entries(useSettingsStore.getState().settings.hud.parts).flatMap(([part, isShown]) => isShown ? [part] : []);
}

/**
 * @description
 * Check if a command can run
 *
 * @param id - The command
 * @returns True if it can, or undefined when there is none
 */
function isAvailable(id: TCommand): boolean | undefined {
  return HUD_COMMANDS.find(command => command.id === id)?.isAvailable();
}

describe("the commands of the HUD", () => {
  it("should have one for every part there is, each with a name of its own", () => {
    expect(HUD_OFFERS.map(offer => offer.part).toSorted()).toEqual(Object.values(EHudPart).toSorted());
    expect(HUD_OFFERS.every(offer => HUD_COMMANDS.some(command => command.id === offer.command && command.title === offer.title))).toBe(true);
    expect(new Set(HUD_COMMANDS.map(command => command.title)).size).toBe(HUD_COMMANDS.length);
  });

  it("should each show their part alone, and hide it again", () => {
    for (const { command: id, part } of HUD_OFFERS) {
      const command = HUD_COMMANDS.find(item => item.id === id);

      runCommand(id);

      expect(listShown()).toEqual([part]);
      expect(command?.isActive?.()).toBe(true);

      runCommand(id);

      expect(listShown()).toEqual([]);
      expect(command?.isActive?.()).toBe(false);
    }
  });

  it("should show everything at once and hide it at once, each only while there is something left to do", () => {
    expect([isAvailable(ECommand.SHOW_HUD), isAvailable(ECommand.HIDE_HUD)]).toEqual([true, false]);

    runCommand(ECommand.TOGGLE_HUD_CHAT);

    expect([isAvailable(ECommand.SHOW_HUD), isAvailable(ECommand.HIDE_HUD)]).toEqual([true, true]);

    runCommand(ECommand.SHOW_HUD);

    expect(listShown()).toHaveLength(Object.values(EHudPart).length);
    expect([isAvailable(ECommand.SHOW_HUD), isAvailable(ECommand.HIDE_HUD)]).toEqual([false, true]);

    runCommand(ECommand.HIDE_HUD);

    expect(listShown()).toEqual([]);
  });
});
