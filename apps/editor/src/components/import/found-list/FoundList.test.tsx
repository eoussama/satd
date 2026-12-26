import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { readScript } from "../../../core/import/reading.helper.ts";
import FoundList from "./FoundList.tsx";



const { textdraws } = readScript(`Logo = TextDrawCreate(1.0, 2.0, "a");
hud[playerid][3] = CreatePlayerTextDraw(playerid, x, 2.0, "ld_beat:chit");
PlayerTextDrawFont(playerid, hud[playerid][3], 4);`);

describe("the list of the TextDraws that were found", () => {
  it("should show the kind, the scope and the name of each, what the code calls it, and where it is created", () => {
    render(<FoundList textdraws={textdraws} picked={null} onPick={() => {}} />);

    const [first, second] = screen.getAllByRole("button");

    expect([first?.title, first?.textContent]).toEqual(["Text, global", "Logo, Text, global, Line 1"]);
    expect([second?.title, second?.textContent]).toEqual(["Sprite, per-player", "hud_3hud[playerid][3], Sprite, per-player, warning, Line 2"]);
    expect(first?.querySelector("[data-severity]")).toBeNull();
    expect(second?.querySelector("[data-severity=warning]")).not.toBeNull();
  });

  it("should tell the one that is clicked, and light the one that is picked", () => {
    const onPick = vi.fn();

    render(<FoundList textdraws={textdraws} picked={textdraws[1]?.textdraw.id ?? null} onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: /Logo/ }));

    expect(onPick).toHaveBeenCalledExactlyOnceWith(textdraws[0]);
    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-current"))).toEqual([null, "true"]);
  });
});
