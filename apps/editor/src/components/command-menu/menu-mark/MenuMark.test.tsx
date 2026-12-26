import { ESeverity } from "@satd/model";
import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EMenuMark } from "../../../core/enums/menu-mark.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import MenuMark from "./MenuMark.tsx";



describe("the picture of a row of the command menu", () => {
  it("should be a color, or none where there is none", () => {
    const { container, rerender } = render(<MenuMark mark={{ kind: EMenuMark.COLOR, color: 0xFF0000FF }} />);

    expect(container.querySelector<HTMLElement>("[style]")?.style.backgroundColor).toContain("255 0 0");

    rerender(<MenuMark mark={{ kind: EMenuMark.COLOR, color: null }} />);

    expect(container.querySelector<HTMLElement>("[style]")?.style.backgroundColor ?? "").toBe("");
  });

  it("should be the mark of an issue, and the icon of a kind", () => {
    const { container, rerender } = render(<MenuMark mark={{ kind: EMenuMark.ISSUE, severity: ESeverity.ERROR }} />);

    expect(container.querySelector("[data-severity=error]")).not.toBeNull();

    rerender(<MenuMark mark={{ kind: EMenuMark.KIND, textdraw: ETextDrawKind.SPRITE }} />);

    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("should be a texture and a model only where the user's game is known", () => {
    const { container, rerender } = render(<MenuMark mark={{ kind: EMenuMark.SPRITE, library: "hud", texture: "arrow" }} />);

    expect(container.innerHTML).toBe("");

    act(() => useGameStore.getState().take(TEST_REPORT));

    expect(container.querySelector("[data-slot=menu-texture] canvas")).not.toBeNull();

    rerender(<MenuMark mark={{ kind: EMenuMark.MODEL, model: 411 }} />);

    expect(container.querySelector("[data-slot=model-portrait]")).not.toBeNull();
  });
});
