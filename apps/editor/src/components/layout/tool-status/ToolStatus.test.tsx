import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ECommand } from "../../../core/enums/command.enum.ts";
import { EStageTool } from "../../../core/enums/stage-tool.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { addSprite } from "../../../test/pointer.ts";
import { knowPrefabs, makePrefab } from "../../../test/prefabs.ts";
import ToolStatus from "./ToolStatus.tsx";



describe("the tool in the status bar", () => {
  it("should say what a drag, a click and a key do with it", () => {
    render(<ToolStatus tool={ETextDrawKind.PREVIEW} />);

    expect(screen.getByText("Drag to draw a model preview.")).toBeDefined();
    expect(screen.getByText("Click for the usual size, Enter for the middle, M to pick another.")).toBeDefined();
  });

  it("should say the key the user gave what puts one in the middle, and none when nothing does", () => {
    render(<ToolStatus tool={ETextDrawKind.BOX} />);

    act(() => useSettingsStore.getState().setShortcuts({ [ECommand.EDIT_CONTENT]: [] }));

    expect(screen.getByText("Click for the usual size.")).toBeDefined();
  });

  it("should say what a click does with a tool that draws nothing, and what else there is to do", () => {
    render(<ToolStatus tool={EStageTool.ZOOM} />);

    expect(screen.getByText("Click to zoom in there.")).toBeDefined();
    expect(screen.getByText("Alt and click to zoom out, drag to fill the view with a frame.")).toBeDefined();
  });

  it("should say what a color is taken for as something is selected and let go of", () => {
    addSprite("icon", 0, 0);
    render(<ToolStatus tool={EStageTool.COLOR} />);
    expect(screen.getByText("Click to copy a color.")).toBeDefined();

    act(() => useDocumentStore.getState().select(["icon"]));
    expect(screen.getByText("Click to take a tint for icon.")).toBeDefined();
  });

  it("should say which prefab is put there, as that is picked and renamed", () => {
    knowPrefabs(makePrefab("p1", "Card"), makePrefab("p2", "Button"));
    useToolStore.getState().pick({ prefab: "p1" });
    render(<ToolStatus tool={EToolKind.PREFAB} />);

    expect(screen.getByText("Click to put Card there.")).toBeDefined();

    act(() => useToolStore.getState().pick({ prefab: "p2" }));
    expect(screen.getByText("Click to put Button there.")).toBeDefined();

    act(() => knowPrefabs(makePrefab("p2", "Price button")));
    expect(screen.getByText("Click to put Price button there.")).toBeDefined();
  });
});
