import type { TShared } from "../../../core/properties/mixed.helper.ts";

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import { requestModelNames } from "../../../core/model/name.helper.ts";
import { MIXED } from "../../../core/properties/mixed.helper.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useModelStore } from "../../../state/model.state.ts";
import { createCustom } from "../../../test/custom.ts";
import { pressAhead } from "../../../test/keys.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ModelBrowser from "./ModelBrowser.tsx";



vi.mock("../../../core/model/portrait.helper.ts", () => ({ watchPortrait: vi.fn(() => () => {}) }));
vi.mock("../../../core/model/name.helper.ts", () => ({ requestModelNames: vi.fn() }));
vi.mock("../../../core/game/game.helper.ts", () => ({ bringFolderBack: vi.fn(async () => {}) }));

const onPick = vi.fn();

/**
 * @description
 * Render the browser
 *
 * @param value - The model that is set
 */
function browse(value: TShared<number> = 411): void {
  render(<TooltipProvider><ModelBrowser value={value} onPick={onPick} /></TooltipProvider>);
}

/**
 * @description
 * List the shelves, with how many models each has
 *
 * @returns What each shelf says
 */
function shelves(): Array<string | null> {
  return within(screen.getByRole("navigation")).getAllByRole("button").map(shelf => shelf.textContent);
}

/**
 * @description
 * Type in the search field
 *
 * @param text - What to type
 */
function search(text: string): void {
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });
}

/**
 * @description
 * List the models that show
 *
 * @returns The name of each tile
 */
function tiles(): Array<string | null> {
  return screen.queryAllByRole("button").filter(button => button.dataset.slot === "model-tile").map(tile => tile.getAttribute("aria-label"));
}

describe("the models to pick from", () => {
  beforeEach(() => {
    onPick.mockClear();
  });

  it("should open on the shelf of the model that is set, and on all models for several", () => {
    browse(446);
    expect(screen.getByRole("button", { current: true }).textContent).toBe("Boats10");
    expect(tiles()).toContain("Squalo 446");
  });

  it("should open on all models when the selected TextDraws differ", () => {
    browse(MIXED);

    expect(screen.getByRole("button", { current: true }).textContent).toMatch(/^All models/);
  });

  it("should show the models of the shelf that is chosen", () => {
    browse();
    fireEvent.click(screen.getByRole("button", { name: /^Skins/ }));

    expect(tiles()[1]).toBe("The Truth 1");
  });

  it("should ask the user's game for the models nobody has a name for, and have a shelf of them once they are known", () => {
    browse();
    expect(requestModelNames).toHaveBeenCalled();
    expect(shelves().some(shelf => shelf?.startsWith("Map objects"))).toBe(false);

    act(() => useModelStore.getState().take(new Map([[1500, "test_crate"]])));
    expect(shelves().at(-1)).toBe("Map objects1");
  });

  it("should go on with what was typed before it was loaded, and pick what that finds first once Enter came as well", async () => {
    const { unmount } = render(<TooltipProvider><ModelBrowser value={411} ahead={{ text: "squalo", keys: [] }} onPick={onPick} /></TooltipProvider>);

    expect(tiles()).toEqual(["Squalo 446"]);
    expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("squalo");
    expect(onPick).not.toHaveBeenCalled();
    unmount();

    render(<TooltipProvider><ModelBrowser value={411} ahead={{ text: "squalo", keys: pressAhead("Enter") }} onPick={onPick} /></TooltipProvider>);
    await act(async () => {});
    expect(onPick.mock.calls).toEqual([[446]]);
  });

  it("should be gone through with the arrows that were pressed before it was loaded, and pick what they lead to", async () => {
    render(<TooltipProvider><ModelBrowser value={411} ahead={{ text: "rc ", keys: pressAhead("ArrowDown", "ArrowDown", "Enter") }} onPick={onPick} /></TooltipProvider>);

    const [, second] = tiles();

    await act(async () => {});
    expect(onPick).toHaveBeenCalledOnce();
    expect(second).toMatch(new RegExp(` ${onPick.mock.calls[0]?.[0]}$`));
  });

  it("should look for what is typed among all models, and narrow it down by shelf", () => {
    browse();
    search("squalo");
    expect(shelves()).toEqual(["All models1", "Vehicles1", "Boats1"]);
    expect(tiles()).toEqual(["Squalo 446"]);

    search("rc ");
    fireEvent.click(screen.getByRole("button", { name: /^SA-MP objects/ }));
    expect(screen.getByRole("button", { current: true }).textContent).toMatch(/^SA-MP objects/);

    search("");
    expect(screen.getByRole("button", { current: true }).textContent).toMatch(/^Sports cars/);
  });

  it("should pick the first that was found on Enter, and the very one a number names", () => {
    browse();
    search("squalo");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });
    search("41");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });

    expect(onPick.mock.calls).toEqual([[446], [41]]);
  });

  it("should have Enter and the arrows wait for what they came right after to be looked for, and drop them for what is typed after that", async () => {
    browse();
    search("s");

    // The letters show at once, and what they find in a render after that.
    await act(async () => {
      search("squalo");
      fireEvent.keyDown(screen.getByRole("searchbox"), { key: "ArrowDown" });

      expect(tiles()).not.toEqual(["Squalo 446"]);
      expect(document.activeElement).toBe(screen.getByRole("searchbox"));
    });

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Squalo 446" }));

    screen.getByRole("searchbox").focus();

    await act(async () => {
      search("sultan");
      fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });

      expect(onPick).not.toHaveBeenCalled();
    });

    expect(onPick.mock.calls).toEqual([[560]]);

    await act(async () => {
      search("squalo");
      fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });
      search("sultan");
    });

    expect(onPick).toHaveBeenCalledOnce();

    // However many they are, none of them is lost.
    await act(async () => {
      search("rc ");

      for (const key of ["ArrowDown", "ArrowDown", "Enter"]) {
        fireEvent.keyDown(screen.getByRole("searchbox"), { key });
      }
    });

    expect(tiles()[1]).toMatch(new RegExp(` ${onPick.mock.calls[1]?.[0]}$`));
  });

  it("should leave to an input method the Enter that ends what it composes, which Safari tells of once that is over", () => {
    browse();
    search("squalo");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter", isComposing: true });
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter", keyCode: 229 });

    expect(onPick).not.toHaveBeenCalled();
  });

  it("should let a number be picked that nothing names, and none a TextDraw cannot hold", () => {
    browse();
    search("32000");
    fireEvent.click(screen.getByRole("button", { name: "Use 32000 all the same" }));
    expect(onPick).toHaveBeenCalledExactlyOnceWith(32000);

    search("99999");
    expect(screen.getByText("No model matches.")).toBeTruthy();
  });

  it("should clear the search on Escape before the key closes anything, and from its button", () => {
    const onKeyDown = vi.fn();

    render(<TooltipProvider><div onKeyDown={onKeyDown} role="presentation"><ModelBrowser value={411} onPick={onPick} /></div></TooltipProvider>);
    search("squalo");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("");

    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    expect(onKeyDown).toHaveBeenCalledOnce();

    search("squalo");
    fireEvent.click(screen.getByRole("button", { name: "Clear the search" }));
    expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("");
  });

  it("should go from the field to the models with the down arrow", () => {
    browse(446);
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "ArrowDown" });

    expect(document.activeElement?.getAttribute("aria-label")).toBe("Squalo 446");
  });

  it("should say why models have no picture while the archives are out of reach, and offer the folder back", () => {
    useGameStore.getState().take({ ...TEST_REPORT, archives: EArchiveReach.AWAY });
    browse();

    expect(screen.getByRole("status").textContent).toContain("Your game folder is out of reach.");
    expect(screen.getByRole("button", { name: "Bring the folder back" })).toBeTruthy();

    act(() => useGameStore.getState().take({ ...TEST_REPORT, archives: EArchiveReach.AT_HAND }));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("should have the custom models of the project on a shelf, and lead to where they are added", () => {
    const onCustoms = vi.fn();

    useCustomStore.getState().open([createCustom(-2000)]);
    render(<TooltipProvider><ModelBrowser value={-2000} onPick={onPick} onCustoms={onCustoms} /></TooltipProvider>);
    expect(screen.getByRole("button", { name: "model-2000 -2000" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Custom models" }));

    expect(onCustoms).toHaveBeenCalledOnce();
  });

  it("should offer only the shelves it is given, and no way to the custom models then", () => {
    render(<TooltipProvider><ModelBrowser value={7} shelves={["skin"]} onPick={onPick} /></TooltipProvider>);

    expect(within(screen.getByRole("navigation", { name: "Kinds of model" })).getAllByRole("button").map(button => button.textContent)).toEqual(["All models311", "Skins311"]);
    expect(screen.queryByRole("button", { name: "Custom models" })).toBeNull();
  });
});
