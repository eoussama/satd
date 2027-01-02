import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { HELP_ENTRIES } from "../../../core/consts/help-entry.const.ts";
import { HELP_PAGES } from "../../../core/consts/help.const.ts";
import { EHelpKind } from "../../../core/enums/help-kind.enum.ts";
import { useHelpStore } from "../../../state/help.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import HelpView from "./HelpView.tsx";



/**
 * @description
 * Render the help on something
 *
 * @param entry - The id of what is read, null for the lists
 * @returns What has all of it
 */
function mount(entry: string | null = null): HTMLElement {
  useHelpStore.getState().open(entry);
  render(<TooltipProvider><HelpView /></TooltipProvider>);

  return screen.getByRole("complementary", { name: "Help" });
}

/**
 * @description
 * Press a button of the help
 *
 * @param name - What it is called
 */
function press(name: RegExp | string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

describe("the help", () => {
  beforeEach(() => {
    useHelpStore.setState({ steps: {}, done: [] });
  });

  it("should list everything under what it is, with the focus on the search", () => {
    const help = mount();

    expect(within(help).getAllByRole("heading", { level: 3 }).map(({ textContent }) => textContent)).toEqual(["Tutorials", "Guides", "Questions", "More"]);
    expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "Search the help" }));
    expect(screen.queryByRole("button", { name: /^Does it work without/ })).toBeNull();

    press("All 16");

    expect(screen.getByRole("button", { name: /^Does it work without/ })).toBeDefined();
    expect(screen.getByRole("link", { name: "Report a problem" }).getAttribute("href")).toMatch(/\/issues\/new/);
  });

  it("should show the answer at once where a question is found first, and say how much was found", () => {
    mount();

    const search = screen.getByRole("searchbox");

    fireEvent.change(search, { target: { value: "internet" } });

    expect(screen.getByRole("heading", { name: "Does it work without the internet?" })).toBeDefined();
    expect(screen.getByText("Yes. Once it was opened, SATD works with no network.")).toBeDefined();

    fireEvent.change(search, { target: { value: "zebra" } });

    expect(screen.getByRole("status").textContent).toBe("Nothing in the help says zebra");

    fireEvent.keyDown(search, { key: "Escape" });

    expect(screen.getByRole("heading", { name: "Tutorials" })).toBeDefined();
  });

  it("should go through a tutorial, keep where somebody is in it, and mark it once it is done", () => {
    mount();
    press(/^Your colors/);

    expect(document.activeElement?.textContent).toBe("Your colors, everywhere");
    expect(screen.getByText("Step 1 of 4")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();

    press("Next");
    press("Next");
    press("Back");
    press("Back to the help");

    expect(screen.getByRole("button", { name: "Your colors, everywhere, begun" }).textContent).toContain("2 of 4");

    press(/^Your colors/);
    press("Next");
    press("Next");
    press("Done");

    expect(screen.getByRole("button", { name: "Your colors, everywhere, done" }).textContent).toContain("3 min");
  });

  it("should go back a step at a time with Escape", () => {
    const help = mount("limits");

    expect(screen.getByRole("heading", { name: "How many TextDraws can a server show?" })).toBeDefined();

    fireEvent.keyDown(help, { key: "Escape" });

    expect(screen.getByRole("heading", { name: "Tutorials" })).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
  });

  it("should not take the focus as the editor opens with it", () => {
    useHelpStore.setState({ isOpen: true, entry: null, isAsked: false });
    render(<TooltipProvider><HelpView /></TooltipProvider>);

    expect(document.activeElement).toBe(document.body);
  });

  it.each(HELP_ENTRIES.map(({ id, kind }) => [id, kind] as const))("should show every page of %s", async (id, kind) => {
    mount(id);

    for (const { title } of HELP_PAGES[id]!) {
      expect(screen.getByRole("complementary").textContent).not.toMatch(/\[\[|\]\]/);

      if (kind === EHelpKind.TUTORIAL) {
        expect(title).not.toBeNull();
        act(() => press(/^(?:Next|Done)$/));
      }
    }

    await waitFor(() => expect(useHelpStore.getState().done.includes(id)).toBe(kind === EHelpKind.TUTORIAL));
  });
});
