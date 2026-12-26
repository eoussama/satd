import type { IIssue } from "@satd/model";

import { EIssueCode, ESeverity } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ELayersTab } from "../../../core/enums/layers-tab.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { ETextIssue } from "../../../core/enums/text-issue.enum.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import IssueCount from "./IssueCount.tsx";



const ERROR: IIssue = { code: EIssueCode.EMPTY_TEXT, severity: ESeverity.ERROR, textdrawId: "a", message: "The text is empty." };
const WARNING: IIssue = { code: EIssueCode.EMBEDDED_COLOR, severity: ESeverity.WARNING, textdrawId: "b", message: "The text holds a color." };

/**
 * @description
 * Render the count of issues
 *
 * @returns The button of the count
 */
function count(): HTMLElement {
  render(<TooltipProvider delay={0}><IssueCount /></TooltipProvider>);

  return screen.getByRole("button");
}

describe("the issue count", () => {
  it("should say that there is no issue, with no mark of one", () => {
    const button = count();

    expect(button.textContent).toBe("No issues");
    expect(button.querySelector("[data-severity]")).toBeNull();
  });

  it("should count the issues, and follow them", () => {
    const button = count();

    act(() => useIssuesStore.getState().report([WARNING]));

    expect(button.textContent).toBe("1 issue");

    act(() => useIssuesStore.getState().report([WARNING, ERROR]));

    expect(button.textContent).toBe("2 issues");
  });

  it("should not count a note, nor carry a mark for one", () => {
    const button = count();

    act(() => useIssuesStore.getState().report([{ code: ETextIssue.SPACE_AT_END, severity: null, textdrawId: "a", message: "It ends in a space." }]));

    expect(button.textContent).toBe("No issues");
    expect(button.querySelector("[data-severity]")).toBeNull();
  });

  it("should carry the mark of the worst issue", () => {
    const button = count();

    act(() => useIssuesStore.getState().report([WARNING]));

    expect(button.querySelector("[data-severity]")?.getAttribute("data-severity")).toBe("warning");

    act(() => useIssuesStore.getState().report([WARNING, ERROR]));

    expect(button.querySelector("[data-severity]")?.getAttribute("data-severity")).toBe("error");
  });

  it("should show the list of issues when it is clicked", () => {
    fireEvent.click(count());

    expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
  });

  it("should open the layers panel for the list when it is collapsed, and leave an open one open", () => {
    const button = count();

    useSettingsStore.getState().togglePanel(EPanel.LAYERS);
    fireEvent.click(button);

    expect(useSettingsStore.getState().settings.panels[EPanel.LAYERS].collapsed).toBe(false);

    fireEvent.click(button);

    expect(useSettingsStore.getState().settings.panels[EPanel.LAYERS].collapsed).toBe(false);
  });

  it("should say what a click on it does in a tooltip", async () => {
    fireEvent.focus(count());

    expect(await screen.findByText("Show the issues")).toBeDefined();
  });
});
