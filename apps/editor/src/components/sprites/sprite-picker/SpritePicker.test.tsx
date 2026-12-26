import type { IGameService } from "../../../core/types/game.type.ts";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { SPRITES_PART } from "../../../core/consts/part.const.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { createCustom } from "../../../test/custom.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { TEST_SERVICE } from "../../../test/service.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SpritePicker from "./SpritePicker.tsx";



vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));

const LIBRARIES = [{ name: "LD_BEAT", path: "models/txd/LD_BEAT.txd", size: 200 }];

let onPick: ReturnType<typeof vi.fn<(text: string) => void>>;

/**
 * @description
 * Render the picker
 */
function mount(): void {
  render(<TooltipProvider><SpritePicker text="LD_BEAT:chit" onPick={onPick} /></TooltipProvider>);
}

describe("the sprite picker", () => {
  // What it holds is loaded a moment after the editor shows.
  beforeAll(async () => void await SPRITES_PART.load());

  beforeEach(() => {
    onPick = vi.fn<(text: string) => void>();

    TEST_SERVICE.current = {
      library: async () => ({ textures: [{ name: "chit", width: 32, height: 32, hasAlpha: true }, { name: "cring", width: 64, height: 64, hasAlpha: true }], problems: [] }),
      thumbnail: async () => null,
    } as unknown as IGameService;
  });

  it("should show nothing while nothing is known of the game", () => {
    mount();

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("should show nothing for a game that has no sprite library", () => {
    useGameStore.getState().take({ ...TEST_REPORT, libraries: [] });
    mount();

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("should offer the dictionary of a custom model of the project, with no game known too", async () => {
    useCustomStore.getState().open([createCustom(-2000)]);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Pick a sprite" }));
    fireEvent.click(await screen.findByRole("button", { name: "mdl-2000:cring, 64 × 64" }));

    expect(onPick).toHaveBeenCalledWith("mdl-2000:cring");
  });

  it("should be a button that opens the libraries of the game in a dialog", async () => {
    useGameStore.getState().take({ ...TEST_REPORT, libraries: LIBRARIES });
    mount();

    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Pick a sprite" }));

    expect(screen.getByRole("dialog", { name: "Pick a sprite" })).toBeDefined();
    expect(await screen.findByRole("button", { name: "LD_BEAT:chit, 32 × 32" })).toBeDefined();
  });

  it("should hand over the text of the texture that is picked, and close", async () => {
    useGameStore.getState().take({ ...TEST_REPORT, libraries: LIBRARIES });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Pick a sprite" }));
    fireEvent.click(await screen.findByRole("button", { name: "LD_BEAT:cring, 64 × 64" }));

    expect(onPick).toHaveBeenCalledWith("LD_BEAT:cring");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("should open anew each time: on the library the sprite names, with nothing searched for", async () => {
    useGameStore.getState().take({ ...TEST_REPORT, libraries: LIBRARIES });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Pick a sprite" }));
    fireEvent.change(await screen.findByRole("searchbox"), { target: { value: "cring" } });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "Pick a sprite" }));

    expect((await screen.findByRole<HTMLInputElement>("searchbox")).value).toBe("");
  });
});
