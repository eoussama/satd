import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { knowPrefabs, makePrefab } from "../../../test/prefabs.ts";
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

  it("should say which prefab is put there, as that is picked and renamed", () => {
    knowPrefabs(makePrefab("p1", "Card"), makePrefab("p2", "Button"));
    useToolStore.getState().pick({ prefab: "p1" });
    render(<ToolStatus kind={EToolKind.PREFAB} />);

    expect(screen.getByText("Click to put Card there.")).toBeDefined();

    act(() => useToolStore.getState().pick({ prefab: "p2" }));
    expect(screen.getByText("Click to put Button there.")).toBeDefined();

    act(() => knowPrefabs(makePrefab("p2", "Price button")));
    expect(screen.getByText("Click to put Price button there.")).toBeDefined();
  });
});
