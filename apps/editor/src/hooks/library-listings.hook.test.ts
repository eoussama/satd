import type { IGameService, ILibraryListing } from "../core/types/game.type.ts";

import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useGameStore } from "../state/game.state.ts";
import { TEST_REPORT } from "../test/report.ts";
import { TEST_SERVICE } from "../test/service.ts";
import { useLibraryListings } from "./library-listings.hook.ts";



vi.mock("../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../test/service.ts")).getTestService }));

const HUD: ILibraryListing = { textures: [{ name: "radardisc", width: 64, height: 64, hasAlpha: true }], problems: [] };
const BEAT: ILibraryListing = { textures: [{ name: "chit", width: 32, height: 32, hasAlpha: true }], problems: [] };

let library: ReturnType<typeof vi.fn<IGameService["library"]>>;

describe("useLibraryListings", () => {
  beforeEach(() => {
    library = vi.fn<IGameService["library"]>(async name => name === "hud" ? HUD : BEAT);
    TEST_SERVICE.current = { library } as unknown as IGameService;
    useGameStore.getState().take({ ...TEST_REPORT });
  });

  it("should know nothing to start with, and read nothing when no library is asked for", () => {
    const { result } = renderHook(() => useLibraryListings([]));

    expect(result.current.size).toBe(0);
    expect(library).not.toHaveBeenCalled();
  });

  it("should read the libraries it is asked for, in order, and know each as soon as it is read", async () => {
    const wanted = ["hud", "LD_BEAT"];
    const { result } = renderHook(() => useLibraryListings(wanted));

    await waitFor(() => expect(result.current.size).toBe(2));

    expect(result.current.get("hud")).toBe(HUD);
    expect(result.current.get("LD_BEAT")).toBe(BEAT);
    expect(library.mock.calls.map(([name]) => name)).toEqual(["hud", "LD_BEAT"]);
  });

  it("should go on knowing what was read when other libraries are asked for", async () => {
    const first = ["hud"];
    const second = ["LD_BEAT"];
    const { result, rerender } = renderHook(({ wanted }) => useLibraryListings(wanted), { initialProps: { wanted: first } });

    await waitFor(() => expect(result.current.size).toBe(1));
    rerender({ wanted: second });
    await waitFor(() => expect(result.current.size).toBe(2));

    expect([...result.current.keys()]).toEqual(["hud", "LD_BEAT"]);
  });

  it("should read them anew once something else is known of the game, and know nothing of them until then", async () => {
    const wanted = ["hud"];
    const { result } = renderHook(() => useLibraryListings(wanted));

    await waitFor(() => expect(result.current.get("hud")).toBe(HUD));
    library.mockResolvedValue(BEAT);
    act(() => useGameStore.getState().take({ ...TEST_REPORT }));
    expect(result.current.size).toBe(0);
    await waitFor(() => expect(result.current.get("hud")).toBe(BEAT));
  });

  it("should read no further once what used it is gone", async () => {
    let release: (listing: ILibraryListing) => void = () => {};

    library.mockImplementationOnce(async () => new Promise<ILibraryListing>((resolve) => {
      release = resolve;
    }));

    const wanted = ["hud", "LD_BEAT"];
    const { unmount } = renderHook(() => useLibraryListings(wanted));

    unmount();
    release(HUD);
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(library.mock.calls.map(([name]) => name)).toEqual(["hud"]);
  });
});
