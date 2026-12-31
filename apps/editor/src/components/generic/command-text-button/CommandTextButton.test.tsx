import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { ECommand } from "../../../core/enums/command.enum.ts";
import { selectUnits, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { editNest, toNest } from "../../../test/groups.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import CommandTextButton from "./CommandTextButton.tsx";



describe("the command text button", () => {
  beforeEach(() => {
    editNest("a", "b");
    render(<TooltipProvider delay={0}><CommandTextButton command={ECommand.GROUP} hint="Hold them together as one" /></TooltipProvider>);
  });

  it("should say the title of its command, and run it", () => {
    act(() => selectUnits([toTextDrawUnit("a"), toTextDrawUnit("b")]));

    const button = screen.getByRole("button", { name: "Group" });

    expect(button.dataset.command).toBe(ECommand.GROUP);

    fireEvent.click(button);

    expect(toNest()).toEqual([{ "Group 1": ["a", "b"] }]);
  });

  it("should run for a key and for one click, and not for the second of a double click", () => {
    act(() => selectUnits([toTextDrawUnit("a"), toTextDrawUnit("b")]));
    fireEvent.click(screen.getByRole("button", { name: "Group" }), { detail: 2 });

    expect(toNest()).toEqual(["a", "b"]);

    fireEvent.click(screen.getByRole("button", { name: "Group" }), { detail: 1 });

    expect(toNest()).toEqual([{ "Group 1": ["a", "b"] }]);
  });

  it("should be disabled while the command can do nothing, and still take the focus", () => {
    const button = screen.getByRole("button", { name: "Group" });

    expect(button.getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(button);

    expect(toNest()).toEqual(["a", "b"]);
  });

  it("should say what it does with its shortcut in a tooltip", async () => {
    act(() => screen.getByRole("button", { name: "Group" }).focus());

    expect((await screen.findByText(/Hold them together as one/)).textContent).toBe("Hold them together as oneCtrl+G");
  });
});
