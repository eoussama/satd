import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { EFont } from "@satd/model";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import GameSection from "./GameSection.tsx";



/**
 * @description
 * The section as a box has it
 *
 * @param props - The selected TextDraws
 * @returns The rendered section
 */
function OfBox(props: ITextDrawsProps): JSX.Element {
  return <GameSection {...props} isBox />;
}

/**
 * @description
 * Read what the switches of the section are called
 *
 * @returns The names, from the top
 */
function switches(): Array<string | null> {
  return screen.getAllByRole("switch").map(toggle => toggle.getAttribute("aria-label"));
}

describe("the section of how it is in the game", () => {
  it("should have a text clicked by players, and its letters as wide as each other by turning proportional off", () => {
    renderSelected(GameSection, { id: "a", font: EFont.PRICEDOWN, text: "Score" });

    expect(switches()).toEqual(["Players can click it", "Even letter widths"]);

    fireEvent.click(screen.getByRole("switch", { name: "Players can click it" }));
    fireEvent.click(screen.getByRole("switch", { name: "Even letter widths" }));

    expect(readTextDraws().map(({ selectable, proportional }) => [selectable, proportional])).toEqual([[true, false]]);
  });

  it("should leave the widths of the letters to the text of a box", () => {
    renderSelected(OfBox, { id: "a", font: EFont.PRICEDOWN, text: "_", useBox: true });

    expect(switches()).toEqual(["Players can click it"]);
  });
});
