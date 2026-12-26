import type { IGameService } from "../../../core/types/game.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useCustomStore } from "../../../state/custom.state.ts";
import { createCustom } from "../../../test/custom.ts";
import { TEST_SERVICE } from "../../../test/service.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SpriteShelves from "./SpriteShelves.tsx";



vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));

describe("what the sprite picker opens", () => {
  it("should offer every library there is, and hand over what is picked", async () => {
    const onPick = vi.fn();

    TEST_SERVICE.current = { library: async () => ({ textures: [{ name: "chit", width: 32, height: 32, hasAlpha: true }], problems: [] }), thumbnail: async () => null } as unknown as IGameService;
    useCustomStore.getState().open([createCustom(-2000)]);
    render(<TooltipProvider><SpriteShelves text="_" onPick={onPick} /></TooltipProvider>);
    fireEvent.click(await screen.findByRole("button", { name: "mdl-2000:chit, 32 × 32" }));

    expect(onPick).toHaveBeenCalledExactlyOnceWith("mdl-2000:chit");
  });
});
