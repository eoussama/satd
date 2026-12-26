import { EAxis } from "@satd/snap";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { readGuideList } from "../../../core/guide/change.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useGuideStore } from "../../../state/guide.state.ts";
import { layGuides } from "../../../test/guides.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import GuideHead from "./GuideHead.tsx";



describe("the head of the properties of a guide", () => {
  beforeEach(() => {
    layGuides([EAxis.X, 320], [EAxis.Y, 100]);
    act(() => useGuideStore.getState().select("x320"));
  });

  it("should say which way the guide runs", () => {
    const { rerender } = render(<TooltipProvider><GuideHead guide={{ id: "x320", axis: EAxis.X, position: 320 }} /></TooltipProvider>);

    expect(screen.getByText("Vertical guide")).toBeDefined();

    rerender(<TooltipProvider><GuideHead guide={{ id: "y100", axis: EAxis.Y, position: 100 }} /></TooltipProvider>);

    expect(screen.getByText("Horizontal guide")).toBeDefined();
  });

  it("should delete the guide that is selected with its button, which can be undone", () => {
    render(<TooltipProvider><GuideHead guide={{ id: "x320", axis: EAxis.X, position: 320 }} /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(readGuideList().map(guide => guide.id)).toEqual(["y100"]);

    act(() => useDocumentStore.getState().undo());

    expect(readGuideList().map(guide => guide.id)).toEqual(["x320", "y100"]);
  });
});
