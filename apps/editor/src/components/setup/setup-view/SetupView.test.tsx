import type { ReactNode } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS } from "../../../core/consts/settings.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Dialog, DialogContent } from "../../ui/dialog.tsx";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SetupView from "./SetupView.tsx";



/**
 * @description
 * Render the setup in a dialog
 */
function mount(): void {
  const frame = (children: ReactNode): ReactNode => <TooltipProvider><Dialog open><DialogContent>{children}</DialogContent></Dialog></TooltipProvider>;

  render(frame(<SetupView />));
}

describe("what the setup shows", () => {
  beforeEach(() => useDialogStore.getState().openDialog(EDialog.SETUP));

  it("should ask for the server, the theme, the background and what the game shows", () => {
    mount();

    expect(screen.getAllByRole("group").flatMap(group => group.getAttribute("data-slot") === "setup-row" ? [group.querySelector("span")?.textContent] : [])).toEqual(["Server", "Theme", "Background", "What the game shows"]);
  });

  it.each(["Skip", "Done"])("should close with %s, with every setting as it was when nothing was touched", (name) => {
    mount();
    fireEvent.click(screen.getByRole("button", { name }));

    expect(useDialogStore.getState().dialog).toBeNull();
    expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
  });
});
