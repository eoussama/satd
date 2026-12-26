import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAnnounceStore } from "../../state/announce.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { findCommand } from "../commands/command.helper.ts";
import { ANNOUNCE_REST } from "../consts/announce.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { announceCommand, describeCommand } from "./command.helper.ts";



describe("what a screen reader is told of a shortcut", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should be the zoom, the theme, and whether what it toggles is on", () => {
    useViewStore.setState({ camera: { x: 0, y: 0, zoom: 0.5 } });

    expect(describeCommand(findCommand(ECommand.ZOOM_IN)!)).toBe("Zoom: 50%");
    expect(describeCommand(findCommand(ECommand.TOGGLE_RULERS)!)).toBe("Rulers: On");
    expect(describeCommand(findCommand(ECommand.HAND_TOOL)!)).toBe("Hand tool: Off");
    expect(describeCommand(findCommand(ECommand.THEME_LIGHT)!)).toBe("Light theme");
  });

  it("should be nothing for a command whose doing is told from the document, or that opens something", () => {
    for (const id of [ECommand.TOGGLE_LOCKED, ECommand.UNDO, ECommand.SETTINGS, ECommand.NUDGE_LEFT]) {
      expect(describeCommand(findCommand(id)!)).toBeNull();
    }
  });

  it("should be told once for a shortcut that is held, with what it led to", () => {
    const zoomIn = findCommand(ECommand.ZOOM_IN)!;

    for (const zoom of [1, 2, 4]) {
      useViewStore.setState({ camera: { x: 0, y: 0, zoom } });
      announceCommand(zoomIn);
      vi.advanceTimersByTime(ANNOUNCE_REST / 2);
    }

    expect(useAnnounceStore.getState().said).toEqual([]);

    vi.advanceTimersByTime(ANNOUNCE_REST);

    expect(useAnnounceStore.getState().said.map(({ message }) => message)).toEqual(["Zoom: 400%"]);
  });
});
