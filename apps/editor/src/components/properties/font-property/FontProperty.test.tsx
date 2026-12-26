import { undoLabel } from "@satd/history";
import { EFont } from "@satd/model";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { pickOption } from "../../../test/select.ts";
import { readTextDraws, renderSelected } from "../../../test/selection.tsx";
import FontProperty from "./FontProperty.tsx";



describe("the font of what is selected", () => {
  it("should be Mixed for kinds that differ, and one for all of them once it is picked, as one step", () => {
    renderSelected(FontProperty, { id: "car" }, { id: "title", font: EFont.PRICEDOWN, text: "Score" });

    const steps = useDocumentStore.getState().history.past.length;

    expect(screen.getByRole("combobox", { name: "Font" }).textContent).toBe("Mixed");

    pickOption("Font", "4 \u00B7 Sprite");

    expect(readTextDraws().map(textdraw => textdraw.font)).toEqual([EFont.SPRITE, EFont.SPRITE]);
    expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Change font");
  });
});
