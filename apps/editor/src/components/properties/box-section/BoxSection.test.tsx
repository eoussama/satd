import { EFont } from "@satd/model";
import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../../state/settings.state.ts";
import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import BoxSection from "./BoxSection.tsx";



describe("the box section", () => {
  it("should turn the box on in its heading, and have the color of a box that is on alone", () => {
    renderSelected(BoxSection, { id: "a", font: EFont.PRICEDOWN, text: "Score" });

    expect(screen.queryByRole("textbox", { name: "Box color" })).toBeNull();

    fireEvent.click(screen.getByRole("switch", { name: "Use box" }));

    expect(readTextDraws()[0]?.useBox).toBe(true);
    expect(screen.getByRole("textbox", { name: "Box color" })).toBeDefined();
  });

  it("should be left out for a sprite, and marked as a whole once the settings have it shown", () => {
    renderSelected(BoxSection, { id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

    expect(screen.queryByRole("region", { name: "Box" })).toBeNull();

    act(() => useSettingsStore.getState().setEditor({ showIgnored: true }));

    expect(screen.getAllByRole("button", { name: /ignored by the game/ }).map(mark => mark.getAttribute("aria-label"))).toEqual(["Box: ignored by the game. A sprite reads none of it."]);
  });
});
