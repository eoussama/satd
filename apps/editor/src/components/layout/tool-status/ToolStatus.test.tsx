import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import ToolStatus from "./ToolStatus.tsx";



describe("the tool in the status bar", () => {
  it("should say what a drag, a click and a key do with it", () => {
    render(<ToolStatus kind={ETextDrawKind.PREVIEW} />);

    expect(screen.getByText("Drag to draw a model preview.")).toBeDefined();
    expect(screen.getByText("Click for the usual size, Enter for the middle, M to pick another.")).toBeDefined();
  });

  it("should say the key the user gave what puts one in the middle, and none when nothing does", () => {
    render(<ToolStatus kind={ETextDrawKind.BOX} />);

    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.EDIT_CONTENT]: [] }));

    expect(screen.getByText("Click for the usual size.")).toBeDefined();
  });
});
