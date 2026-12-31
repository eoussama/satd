import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { startProject } from "../../../core/project/session.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SceneTiles from "./SceneTiles.tsx";



vi.mock("../../../core/consts/scene.const.ts", async original => ({
  ...await original<typeof import("../../../core/consts/scene.const.ts")>(),
  SCENES: (await import("../../../test/scenes.ts")).TEST_SCENES,
}));

describe("the backgrounds in the setup", () => {
  it("should be black and each picture, called by its name, with what new projects are over pressed", () => {
    useSettingsStore.getState().setEditor({ scene: "base" });
    render(<TooltipProvider><SceneTiles /></TooltipProvider>);

    expect(screen.getAllByRole("button").map(tile => [tile.getAttribute("aria-label"), tile.getAttribute("aria-pressed")])).toEqual([["Black", "false"], ["Desert", "false"], ["Desert base", "true"]]);
    expect(Array.from(document.querySelectorAll("img"), image => image.getAttribute("src"))).toEqual(["./backgrounds/small/desert.webp", "./backgrounds/small/base.webp"]);
  });

  it("should lay new projects over the one that is clicked, the one behind too, and over black again", () => {
    startProject();
    render(<TooltipProvider><SceneTiles /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Desert" }));
    fireEvent.click(screen.getByRole("button", { name: "Desert" }));

    expect(useSettingsStore.getState().settings.editor.scene).toBe("desert");
    expect(useViewStore.getState().background.scene).toBe("desert");
    expect(screen.getByRole("button", { name: "Desert" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Black" }));

    expect(useSettingsStore.getState().settings.editor.scene).toBeNull();
    expect(useViewStore.getState().background.scene).toBeUndefined();
  });
});
