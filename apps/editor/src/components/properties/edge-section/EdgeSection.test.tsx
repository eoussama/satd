import type { TFont } from "@satd/model";

import { EFont } from "@satd/model";
import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useSettingsStore } from "../../../state/settings.state.ts";
import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import EdgeSection from "./EdgeSection.tsx";



const COLOR = "Background color";

describe("the section of the outline and the shadow", () => {
  beforeEach(() => {
    useSettingsStore.getState().setEditor({ showIgnored: true });
  });

  it("should mark the shadow alone while an outline is drawn in its place, and still take a size for it", () => {
    renderSelected(EdgeSection, { id: "a", font: EFont.PRICEDOWN, text: "Score", outline: 1, shadow: 2 });

    const shadow = screen.getByRole("spinbutton", { name: "Shadow size" });

    expect(screen.getAllByRole("button", { name: /ignored by the game/ }).map(mark => mark.getAttribute("aria-label"))).toEqual(["Shadow: ignored by the game. The outline replaces the shadow."]);
    expect([shadow.closest("[data-ignored]") === null, screen.getByRole("spinbutton", { name: "Outline size" }).closest("[data-ignored]") === null]).toEqual([false, true]);

    fireEvent.change(shadow, { target: { value: "12" } });
    fireEvent.keyDown(shadow, { key: "Enter" });

    expect(readTextDraws()[0]?.shadow).toBe(12);
  });

  it.each<readonly [name: string, fonts: ReadonlyArray<TFont>, isThere: boolean]>([
    ["a text", [EFont.PRICEDOWN], true],
    ["a sprite", [EFont.SPRITE], true],
    ["a model preview, which has it behind the model", [EFont.PREVIEW], false],
    ["a sprite and a model preview", [EFont.SPRITE, EFont.PREVIEW], false],
  ])("should say of the color of %s what there is", (_name, fonts, isThere) => {
    renderSelected(EdgeSection, ...fonts.map((font, index) => ({ id: `t${index}`, font, text: "hud:radardisc" })));

    expect(screen.queryByRole("textbox", { name: COLOR }) !== null).toBe(isThere);
  });
});
