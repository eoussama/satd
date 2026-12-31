import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { pressAhead } from "../../../test/keys.ts";
import SpriteNames from "./SpriteNames.tsx";



describe("the names of the sprites", () => {
  it("should list the textures every player has under their library, with the one that is set marked", () => {
    render(<SpriteNames text="hud:radardisc" onPick={() => {}} />);

    expect(screen.getByRole("region", { name: "LD_BEAT" }).querySelectorAll("button").length).toBeGreaterThan(5);
    expect(screen.getAllByRole("button", { pressed: true }).map(button => button.getAttribute("aria-label"))).toEqual(["hud:radardisc"]);
  });

  it("should find by the library and by the texture, pick the first with Enter, and clear with Escape", () => {
    const onPick = vi.fn();

    render(<SpriteNames text="hud:radardisc" onPick={onPick} />);

    const field = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search sprites" });

    fireEvent.change(field, { target: { value: "beat:cir" } });
    expect([...document.querySelectorAll("[data-slot=sprite-name]")].map(button => button.textContent)).toEqual(["circle"]);

    fireEvent.keyDown(field, { key: "Enter" });
    expect(onPick).toHaveBeenCalledWith("LD_BEAT:circle");

    fireEvent.change(field, { target: { value: "nothing is called this" } });
    expect(screen.getByText("No library and no texture matches.")).toBeDefined();

    fireEvent.keyDown(field, { key: "Escape" });
    expect(field.value).toBe("");
  });

  it("should go on with what was typed before it was loaded, Enter included", async () => {
    const onPick = vi.fn();

    render(<SpriteNames text="hud:radardisc" ahead={{ text: "beat:cir", keys: pressAhead("Enter") }} onPick={onPick} />);
    await act(async () => {});

    expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("beat:cir");
    expect(onPick.mock.calls).toEqual([["LD_BEAT:circle"]]);
  });

  it("should be gone through with the arrows that were pressed before it was loaded, and pick what they lead to", async () => {
    const onPick = vi.fn();

    render(<SpriteNames text="hud:fist" ahead={{ text: "", keys: pressAhead("ArrowDown", "ArrowDown", "ArrowDown") }} onPick={onPick} />);
    await act(async () => {});
    expect(document.activeElement?.getAttribute("aria-label")).toBe("hud:radarRingPlane");
    expect(onPick).not.toHaveBeenCalled();
    cleanup();

    render(<SpriteNames text="hud:fist" ahead={{ text: "", keys: pressAhead("ArrowDown", "ArrowDown", "Enter") }} onPick={onPick} />);
    await act(async () => {});
    expect(onPick.mock.calls).toEqual([["hud:radardisc"]]);
  });

  it("should be gone to from the field with the arrow down, at the one that is set, and gone through with the arrow keys", () => {
    render(<SpriteNames text="hud:fist" onPick={() => {}} />);
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "ArrowDown" });

    expect(document.activeElement?.getAttribute("aria-label")).toBe("hud:fist");

    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("hud:radardisc");

    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("fonts:font1");
  });

  it("should hand on the press on a name, which may carry it away, and lead to where the game's files are given", () => {
    const onHold = vi.fn();

    render(<SpriteNames text="hud:fist" onPick={() => {}} onHold={onHold} />);
    fireEvent.pointerDown(screen.getByRole("button", { name: "hud:arrow" }));

    expect(onHold.mock.calls[0]?.[0]).toBe("hud:arrow");

    fireEvent.click(screen.getByRole("button", { name: "Game files" }));
    expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.GAME });
  });
});
