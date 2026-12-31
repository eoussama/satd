import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { ESetupPage } from "../../../core/enums/setup-page.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SetupStepper from "./SetupStepper.tsx";



/**
 * @description
 * Read what each step shows before its name: its number, or a check mark
 *
 * @returns The marks, in order
 */
function listMarks(): ReadonlyArray<string | null | undefined> {
  return screen.getAllByRole("button").map(step => step.querySelector("svg") === null ? step.querySelector("span")?.textContent : "done");
}

describe("the steps of the setup", () => {
  beforeEach(() => useDialogStore.getState().openDialog(EDialog.SETUP));

  it("should be three in a list, called by their names alone, with the one it is on said", () => {
    render(<TooltipProvider><SetupStepper /></TooltipProvider>);

    const steps = within(screen.getByRole("list", { name: "Steps of the setup" })).getAllByRole("button");

    expect(steps.map(step => [step.getAttribute("aria-current"), step.querySelector("span:last-child")?.textContent])).toEqual([["step", "Editor"], [null, "Game"], [null, "Assets"]]);
    expect(screen.getByRole("button", { name: "Editor", current: "step" })).toBeDefined();
    expect(listMarks()).toEqual(["1", "2", "3"]);
  });

  it("should have a check mark on those behind", () => {
    render(<TooltipProvider><SetupStepper /></TooltipProvider>);
    act(() => useDialogStore.getState().turnSetup(ESetupPage.ASSETS));

    expect(listMarks()).toEqual(["done", "done", "3"]);
  });

  it("should each be gone to at any time", () => {
    render(<TooltipProvider><SetupStepper /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Assets" }));

    expect(useDialogStore.getState().setupPage).toBe(ESetupPage.ASSETS);

    fireEvent.click(screen.getByRole("button", { name: "Editor" }));

    expect(useDialogStore.getState().setupPage).toBe(ESetupPage.EDITOR);
  });
});
