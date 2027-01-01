import type { TArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import type { IGameService, ILibraryListing } from "../../../core/types/game.type.ts";

import { EGameProblemCode } from "@satd/game";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import { MIXED } from "../../../core/properties/mixed.helper.ts";
import { buildSpriteShelves, WEAPON_SHELF } from "../../../core/sprite/shelf.helper.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { pressAhead } from "../../../test/keys.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { TEST_SERVICE } from "../../../test/service.ts";
import SpriteBrowser from "./SpriteBrowser.tsx";



vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));

const LIBRARIES = [
  { name: "hud", path: "models/hud.txd", size: 100 },
  { name: "LD_BEAT", path: "models/txd/LD_BEAT.txd", size: 200 },
  { name: "LD_NONE", path: "models/txd/LD_NONE.txd", size: 300 },
];

const SHELVES = buildSpriteShelves(LIBRARIES, []);

const LISTINGS: Record<string, ILibraryListing> = {
  hud: { textures: [{ name: "radardisc", width: 64, height: 64, hasAlpha: true }, { name: "radar_centre", width: 16, height: 16, hasAlpha: true }], problems: [] },
  LD_BEAT: { textures: [{ name: "chit", width: 32, height: 32, hasAlpha: true }, { name: "cring", width: 64, height: 64, hasAlpha: true }], problems: [] },
  colt45: { textures: [{ name: "gun_body", width: 64, height: 64, hasAlpha: false }, { name: "colt45icon", width: 64, height: 64, hasAlpha: true }], problems: [] },
  LD_NONE: { textures: [], problems: [{ code: EGameProblemCode.UNREADABLE_FILE, path: "models/txd/LD_NONE.txd", message: "models/txd/LD_NONE.txd is not a texture dictionary the game reads." }] },
};

let library: ReturnType<typeof vi.fn<IGameService["library"]>>;
let onPick: ReturnType<typeof vi.fn<(text: string) => void>>;

/**
 * @description
 * Render the browser over the libraries of the test
 *
 * @param text - The text the sprite names a texture with now
 */
function mount(text: string | typeof MIXED = "_"): void {
  render(<SpriteBrowser shelves={SHELVES} text={text} onPick={onPick} />);
}

/**
 * @description
 * Read the libraries the list shows
 *
 * @returns What each row of the list says
 */
function libraries(): Array<string | null> {
  return within(screen.getByRole("navigation", { name: "Libraries" })).getAllByRole("button").map(button => button.textContent);
}

/**
 * @description
 * Read the textures that show
 *
 * @returns What each tile is called
 */
function tiles(): Array<string | null> {
  return [...document.querySelectorAll("[data-slot='sprite-tile']")].map(tile => tile.getAttribute("aria-label"));
}

/**
 * @description
 * Type in the search field
 *
 * @param text - What to type
 */
function search(text: string): void {
  fireEvent.change(screen.getByRole("searchbox", { name: "Search sprites" }), { target: { value: text } });
}

describe("the sprite browser", () => {
  beforeEach(() => {
    library = vi.fn<IGameService["library"]>(async name => LISTINGS[name] ?? { textures: [], problems: [] });
    onPick = vi.fn<(text: string) => void>();
    TEST_SERVICE.current = { library, thumbnail: async () => null } as unknown as IGameService;
    useGameStore.getState().take({ ...TEST_REPORT });
  });

  it("should list the libraries of the game, and open on the first when the sprite names none of them", async () => {
    mount();

    await waitFor(() => expect(tiles()).toEqual(["hud:radardisc 64 × 64", "hud:radar_centre 16 × 16"]));

    expect(libraries()).toEqual(["Weapon icons", "hud2", "LD_BEAT", "LD_NONE"]);
    expect(within(screen.getByRole("navigation", { name: "Libraries" })).getByRole("button", { name: /^hud/ }).getAttribute("aria-current")).toBe("true");
  });

  it("should pick for the Enter that came before it once every library was read, and not when something else is typed meanwhile", async () => {
    const { unmount } = render(<SpriteBrowser shelves={SHELVES} text="_" ahead={{ text: "cring", keys: pressAhead("Enter") }} onPick={onPick} />);

    expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("cring");
    expect(onPick).not.toHaveBeenCalled();
    await waitFor(() => expect(onPick.mock.calls).toEqual([["LD_BEAT:cring"]]));
    unmount();
    onPick.mockClear();

    render(<SpriteBrowser shelves={SHELVES} text="_" ahead={{ text: "cring", keys: pressAhead("Enter") }} onPick={onPick} />);
    search("chit");
    await waitFor(() => expect(tiles()).toEqual(["LD_BEAT:chit 32 × 32"]));
    await waitFor(() => expect(screen.queryByText("Searching the libraries")).toBeNull());
    expect(onPick).not.toHaveBeenCalled();
  });

  it("should have the arrow down and Enter wait while no texture was found yet, and pick at once what shows", async () => {
    mount();
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("hud:radar_centre 16 × 16"));

    screen.getByRole("searchbox").focus();
    search("cring");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });
    expect(onPick).not.toHaveBeenCalled();
    await waitFor(() => expect(onPick.mock.calls).toEqual([["LD_BEAT:cring"]]));

    search("chit");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });
    expect(onPick.mock.lastCall).toEqual(["LD_BEAT:chit"]);
  });

  it("should read only the library that shows", async () => {
    mount();

    await waitFor(() => expect(tiles()).toHaveLength(2));

    expect(library.mock.calls).toEqual([["hud"]]);
  });

  it("should open on the library the sprite names, whatever its letter case, with its texture marked", async () => {
    mount("ld_beat:CRING");

    await waitFor(() => expect(tiles()).toEqual(["LD_BEAT:chit 32 × 32", "LD_BEAT:cring 64 × 64"]));

    expect(screen.getByRole("button", { name: "LD_BEAT:cring 64 × 64" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "LD_BEAT:chit 32 × 32" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("should bring the library and the texture the sprite names into view", async () => {
    const shown: Array<string | null> = [];

    const spy = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
      shown.push(this.getAttribute("aria-label") ?? this.textContent);
    });

    mount("ld_beat:CRING");

    await waitFor(() => expect(shown).toEqual(["LD_BEAT", "LD_BEAT:cring 64 × 64"]));

    spy.mockRestore();
  });

  it("should open on the first library, with nothing marked, for sprites whose texts differ", async () => {
    mount(MIXED);

    await waitFor(() => expect(tiles()).toHaveLength(2));

    expect(document.querySelectorAll("[aria-pressed='true']")).toHaveLength(0);
  });

  it("should say that a library is being read until it is", async () => {
    mount();

    expect(screen.getByRole("status").textContent).toBe("Reading hud");

    await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  });

  it("should show the textures of the library that is chosen from the list, and read it then", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "LD_BEAT" }));

    await waitFor(() => expect(tiles()).toEqual(["LD_BEAT:chit 32 × 32", "LD_BEAT:cring 64 × 64"]));

    expect(library.mock.calls.map(([name]) => name)).toEqual(["hud", "LD_BEAT"]);
  });

  it("should hand over the text of the texture that is picked", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "LD_BEAT" }));
    fireEvent.click(await screen.findByRole("button", { name: "LD_BEAT:chit 32 × 32" }));

    expect(onPick).toHaveBeenCalledWith("LD_BEAT:chit");
  });

  it("should say why a library could not be read, in the words of the game package", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "LD_NONE" }));

    expect(await screen.findByText("models/txd/LD_NONE.txd is not a texture dictionary the game reads.")).toBeDefined();
  });

  describe("the weapon icons", () => {
    /**
     * @description
     * Render the browser on the weapon icons
     *
     * @param archives - How far the archives of the game are
     */
    function open(archives: TArchiveReach): void {
      useGameStore.getState().take({ ...TEST_REPORT, archives });
      mount();
      fireEvent.click(screen.getByRole("button", { name: "Weapon icons" }));
    }

    it("should show together, each picked by the library of its weapon, with nothing else those hold", async () => {
      open(EArchiveReach.AT_HAND);
      fireEvent.click(await screen.findByRole("button", { name: "colt45:colt45icon 64 × 64" }));

      expect(tiles()).toEqual(["colt45:colt45icon 64 × 64"]);
      expect(onPick).toHaveBeenCalledExactlyOnceWith("colt45:colt45icon");
    });

    it("should say that the archives are out of reach, with the button that brings the folder back", () => {
      open(EArchiveReach.AWAY);

      expect(screen.getByText("The weapon icons are in the archives of your game, whose folder is out of reach.")).toBeDefined();
      expect(screen.getByRole("button", { name: "Bring the folder back" })).toBeDefined();
    });

    it("should say that the folder has none", async () => {
      library.mockResolvedValue({ textures: [], problems: [] });
      open(EArchiveReach.NONE);

      expect(await screen.findByText("Your game folder has no archive with weapon icons in it.")).toBeDefined();
      expect(screen.queryByRole("button", { name: "Bring the folder back" })).toBeNull();
    });
  });

  describe("searching", () => {
    it("should find a texture in every library, and list the libraries that have a match with how many", async () => {
      mount();
      search("  CRing ");

      await waitFor(() => expect(libraries()).toEqual(["LD_BEAT1"]));

      expect(tiles()).toEqual(["LD_BEAT:cring 64 × 64"]);
      expect(library.mock.calls.map(([name]) => name).toSorted()).toEqual([...WEAPON_SHELF.libraries, "LD_BEAT", "LD_NONE", "hud"].toSorted());
    });

    it("should find every texture of a library by the name of the library", async () => {
      mount();
      search("ld_b");

      await waitFor(() => expect(tiles()).toEqual(["LD_BEAT:chit 32 × 32", "LD_BEAT:cring 64 × 64"]));
    });

    it("should narrow a library down by what follows its colon", async () => {
      mount();
      search("hud:radar_");

      await waitFor(() => expect(tiles()).toEqual(["hud:radar_centre 16 × 16"]));
    });

    it("should stay on the library that was chosen while it still has a match, and go to the first that has one otherwise", async () => {
      mount();
      fireEvent.click(screen.getByRole("button", { name: "LD_BEAT" }));
      search("r");

      await waitFor(() => expect(libraries()).toEqual(["hud2", "LD_BEAT1"]));

      expect(tiles()).toEqual(["LD_BEAT:cring 64 × 64"]);

      search("radar");

      await waitFor(() => expect(libraries()).toEqual(["hud2"]));

      expect(tiles()).toHaveLength(2);
    });

    it("should pick the first that was found on Enter, and nothing while nothing is searched for or found", async () => {
      const enter = (): boolean => fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });

      mount();
      await waitFor(() => expect(tiles()).toHaveLength(2));
      enter();
      search("nothing of the kind");
      await screen.findByText("No library and no texture matches.", { selector: "nav p, p:not(.sr-only)" });
      enter();

      expect(onPick).not.toHaveBeenCalled();

      search("cring");
      await waitFor(() => expect(tiles()).toEqual(["LD_BEAT:cring 64 × 64"]));
      enter();

      expect(onPick).toHaveBeenCalledExactlyOnceWith("LD_BEAT:cring");
    });

    it("should leave to an input method the Enter that ends what it composes, which Safari tells of once that is over", async () => {
      mount();
      search("cring");
      await waitFor(() => expect(tiles()).toEqual(["LD_BEAT:cring 64 × 64"]));
      fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter", isComposing: true });
      fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter", keyCode: 229 });

      expect(onPick).not.toHaveBeenCalled();
    });

    it("should tell a screen reader how many textures there are once they are known, and that none matches", async () => {
      mount("LD_BEAT:chit");

      const told = document.querySelector("[aria-live=polite]");

      expect(told?.textContent).toBe("");
      await waitFor(() => expect(told?.textContent).toBe("LD_BEAT: 2 textures"));

      search("cring");
      await waitFor(() => expect(told?.textContent).toBe("LD_BEAT: 1 texture"));

      search("nothing of the kind");
      await waitFor(() => expect(told?.textContent).toBe("No library and no texture matches."));
    });

    it("should say that nothing matches once every library was looked in", async () => {
      mount();
      search("nothing of the kind");

      expect(await screen.findByText("No library and no texture matches.", { selector: "nav p, p:not(.sr-only)" })).toBeDefined();
      expect(within(screen.getByRole("navigation", { name: "Libraries" })).queryAllByRole("button")).toEqual([]);
    });

    it("should clear what was typed with its button, which shows while there is something to clear, and go on searching", () => {
      mount("_");

      expect(screen.queryByRole("button", { name: "Clear the search" })).toBeNull();

      search("cring");
      fireEvent.click(screen.getByRole("button", { name: "Clear the search" }));

      expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
      expect(document.activeElement).toBe(screen.getByRole("searchbox"));
      expect(screen.queryByRole("button", { name: "Clear the search" })).toBeNull();
    });

    it("should clear what was typed on Escape, and keep the key to itself", async () => {
      const onKeyDown = vi.fn();

      render(<div onKeyDown={onKeyDown}><SpriteBrowser shelves={SHELVES} text="_" onPick={onPick} /></div>);
      search("cring");
      fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });

      expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
      expect(onKeyDown).not.toHaveBeenCalled();

      fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });

      expect(onKeyDown).toHaveBeenCalledOnce();
    });
  });
});
