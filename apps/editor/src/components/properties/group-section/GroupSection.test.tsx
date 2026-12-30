import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { getSelectedUnits, selectUnits, toGroupUnit, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { editNest, toNest } from "../../../test/groups.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import GroupSection from "./GroupSection.tsx";



describe("the section of the properties that holds things together", () => {
  it("should group several, and be called after what they are", () => {
    editNest("a", "b");
    act(() => selectUnits([toTextDrawUnit("a"), toTextDrawUnit("b")]));
    render(<TooltipProvider><GroupSection isOne={false} hasGroup={false} /></TooltipProvider>);

    expect(screen.getByRole("heading", { name: "Together" })).toBeDefined();
    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Group", "Make a prefab"]);

    fireEvent.click(screen.getByRole("button", { name: "Group" }));

    expect(toNest()).toEqual([{ "Group 1": ["a", "b"] }]);
  });

  it("should take one group apart", () => {
    editNest({ Card: ["a", "b"] });
    act(() => selectUnits([toGroupUnit("Card")]));
    render(<TooltipProvider><GroupSection isOne hasGroup /></TooltipProvider>);

    expect(screen.getByRole("heading", { name: "Group" })).toBeDefined();
    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Ungroup", "Make a prefab"]);

    fireEvent.click(screen.getByRole("button", { name: "Ungroup" }));

    expect(toNest()).toEqual(["a", "b"]);
    expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toTextDrawUnit("b")]);
  });

  it("should do either with a group among others", () => {
    editNest({ Card: ["a"] }, "b");
    act(() => selectUnits([toGroupUnit("Card"), toTextDrawUnit("b")]));
    render(<TooltipProvider><GroupSection isOne={false} hasGroup /></TooltipProvider>);

    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["Group", "Ungroup", "Make a prefab"]);
  });
});
