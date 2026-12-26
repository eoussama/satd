import type { TTextDrawInit } from "@satd/model";
import type { JSX } from "react";

import type { ITextDrawsProps } from "../../../core/types/props/textdraws.props.type.ts";

import { EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { renderSelected } from "../../../test/selection.tsx";
import PlaceSection from "./PlaceSection.tsx";



/**
 * @description
 * The section as a box has it
 *
 * @param props - The selected TextDraws
 * @returns The rendered section
 */
function OfBox(props: ITextDrawsProps): JSX.Element {
  return <PlaceSection {...props} isBox />;
}

/**
 * @description
 * Read what the rows are called, each with the labels of its fields
 *
 * @returns The rows, from the top
 */
function rows(): Array<string> {
  return [...document.querySelectorAll("[data-slot='property-row']")]
    .map(row => [row.firstElementChild?.textContent, ...[...row.querySelectorAll("label")].map(label => label.textContent)].join(" "));
}

const TEXT = { font: EFont.PRICEDOWN, text: "Score" } as const satisfies Partial<TTextDrawInit>;

describe("the place section", () => {
  it.each([
    [EAlignment.LEFT, ["Right edge X", "Click height Y"]],
    [EAlignment.CENTER, ["Click height X", "Width Y"]],
  ] as const)("should call the text size of a text by what it means for alignment %i, on a row each", (alignment, size) => {
    renderSelected(PlaceSection, { id: "a", ...TEXT, alignment });

    expect(rows()).toEqual(["Position X Y", ...size]);
  });

  it("should have the width and the height of a picture in one row", () => {
    renderSelected(PlaceSection, { id: "a" });

    expect(rows()).toEqual(["Position X Y", "Size W H"]);
  });

  it("should have the two under the name a script has for them where they mean something else for each", () => {
    renderSelected(PlaceSection, { id: "a" }, { id: "b", ...TEXT });

    expect(rows()).toEqual(["Position X Y", "Text size X Y"]);
  });

  it("should have how tall a box is, which is how tall its letters are", () => {
    renderSelected(OfBox, { id: "a", ...TEXT, text: "_", useBox: true });

    expect(rows().slice(0, 2)).toEqual(["Position X Y", "Letters X Y"]);
  });
});
