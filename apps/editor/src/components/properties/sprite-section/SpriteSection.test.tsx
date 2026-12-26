import { EFont } from "@satd/model";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import SpriteSection from "./SpriteSection.tsx";



describe("the sprite section", () => {
  it("should name the picture and tint it, of the sprites alone", () => {
    renderSelected(SpriteSection, { id: "logo", font: EFont.SPRITE, text: "LD_SPAC:white" }, { id: "title", font: EFont.PRICEDOWN, text: "Score", color: 0xFF0000FF });

    const picture = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Picture, texture" });
    const tint = screen.getByRole("textbox", { name: "Tint" });

    expect(picture.value).toBe("LD_SPAC:white");

    fireEvent.change(picture, { target: { value: "hud:radardisc" } });
    fireEvent.change(tint, { target: { value: "0x11223344" } });
    fireEvent.keyDown(tint, { key: "Enter" });

    expect(readTextDraws().map(({ text, color }) => [text, color])).toEqual([["hud:radardisc", 0x11223344], ["Score", 0xFF0000FF]]);
  });

  it("should leave the font to the section of the texts unless it is given it", () => {
    renderSelected(SpriteSection, { id: "logo", font: EFont.SPRITE, text: "LD_SPAC:white" });

    expect(screen.queryByRole("combobox", { name: "Font" })).toBeNull();
  });
});
