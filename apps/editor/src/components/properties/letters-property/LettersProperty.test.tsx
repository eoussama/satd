import { EFont } from "@satd/model";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import LettersProperty from "./LettersProperty.tsx";



describe("how large the letters are", () => {
  it("should be how wide and how tall, each called by the row it is in and by what a script calls it", () => {
    renderSelected(LettersProperty, { id: "a", font: EFont.PRICEDOWN, text: "Score", letterSize: { x: 0.5, y: 2 } });

    const [width, height] = ["X", "Y"].map(side => screen.getByRole<HTMLInputElement>("spinbutton", { name: `Letters, letter size ${side}` }));

    expect([width?.value, height?.value]).toEqual(["0.5", "2"]);

    fireEvent.keyDown(height!, { key: "ArrowUp" });

    expect(readTextDraws()[0]?.letterSize.x).toBe(0.5);
    expect(readTextDraws()[0]?.letterSize.y).toBeCloseTo(2.01, 5);
  });
});
