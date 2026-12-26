import { undoLabel } from "@satd/history";
import { EFont } from "@satd/model";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import BehindSection from "./BehindSection.tsx";



describe("what lies behind a model", () => {
  it("should be the background color of the previews alone, whatever else is selected", () => {
    renderSelected(BehindSection, { id: "car", backgroundColor: 0x000000FF }, { id: "title", font: EFont.PRICEDOWN, text: "Score", backgroundColor: 0xFF0000FF });

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Color behind the model" });

    expect(field.value).toBe("0x000000FF");

    fireEvent.change(field, { target: { value: "0x11223344" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(readTextDraws().map(textdraw => textdraw.backgroundColor)).toEqual([0x11223344, 0xFF0000FF]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Change background color");
  });
});
