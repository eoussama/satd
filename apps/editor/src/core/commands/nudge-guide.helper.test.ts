import type { TCommand } from "../enums/command.enum.ts";

import { EAxis } from "@satd/snap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { layGuides, readPlaces } from "../../test/guides.ts";
import { countSteps } from "../../test/menu.ts";
import { ECommand } from "../enums/command.enum.ts";
import { changeGuide } from "../guide/change.helper.ts";
import { findCommand, runCommand } from "./command.helper.ts";
import { NUDGE_PAUSE } from "./nudge.helper.ts";



describe("the arrow keys, with a guide selected", () => {
  let now = 0;

  beforeEach(() => {
    now += 100_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    layGuides([EAxis.X, 100], [EAxis.Y, 200]);
    useGuideStore.getState().select("x100");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each<readonly [TCommand, string, string]>([
    [ECommand.NUDGE_LEFT, "x100", "x 99"],
    [ECommand.NUDGE_RIGHT, "x100", "x 101"],
    [ECommand.BIG_NUDGE_LEFT, "x100", "x 90"],
    [ECommand.BIG_NUDGE_RIGHT, "x100", "x 110"],
    [ECommand.NUDGE_UP, "y200", "y 199"],
    [ECommand.NUDGE_DOWN, "y200", "y 201"],
    [ECommand.BIG_NUDGE_UP, "y200", "y 190"],
    [ECommand.BIG_NUDGE_DOWN, "y200", "y 210"],
  ])("should move it by one, and by ten with Shift: %s", (command, id, place) => {
    useGuideStore.getState().select(id);
    runCommand(command);

    expect(readPlaces()).toContain(place);
    expect(useGuideStore.getState().selected).toBe(id);
  });

  it("should move it by a pixel of the target screen with Alt", () => {
    useViewStore.getState().setScreen({ width: 1280, height: 720 });
    runCommand(ECommand.PIXEL_NUDGE_RIGHT);

    expect(readPlaces()).toContain("x 100.5");
  });

  it("should move it by what the settings have a TextDraw moved by", () => {
    useSettingsStore.getState().setCanvas({ nudge: 0.1 });
    runCommand(ECommand.NUDGE_RIGHT);
    runCommand(ECommand.NUDGE_RIGHT);
    runCommand(ECommand.NUDGE_RIGHT);

    expect(readPlaces()).toContain("x 100.3");
  });

  it("should not go along itself, which would do nothing", () => {
    for (const command of [ECommand.NUDGE_UP, ECommand.NUDGE_DOWN, ECommand.BIG_NUDGE_UP]) {
      expect(findCommand(command)?.isAvailable()).toBe(false);
    }

    useGuideStore.getState().select(null);

    expect(findCommand(ECommand.NUDGE_LEFT)?.isAvailable()).toBe(false);
  });

  it("should be one step for keys that follow one another, and another after a rest", () => {
    runCommand(ECommand.NUDGE_RIGHT);
    runCommand(ECommand.NUDGE_RIGHT);
    runCommand(ECommand.NUDGE_LEFT);

    expect(countSteps()).toBe(2);

    now += NUDGE_PAUSE;
    runCommand(ECommand.NUDGE_RIGHT);

    expect(countSteps()).toBe(3);

    useDocumentStore.getState().undo();

    expect(readPlaces()).toContain("x 101");
  });

  it("should be a step of its own for each guide, and after something else was done to it", () => {
    runCommand(ECommand.NUDGE_RIGHT);
    useGuideStore.getState().select("y200");
    runCommand(ECommand.NUDGE_DOWN);

    expect(countSteps()).toBe(3);

    useGuideStore.getState().select("x100");
    runCommand(ECommand.NUDGE_RIGHT);
    changeGuide("x100", 300);
    runCommand(ECommand.NUDGE_RIGHT);

    expect(countSteps()).toBe(6);

    useDocumentStore.getState().undo();

    expect(readPlaces()).toContain("x 300");
  });
});
