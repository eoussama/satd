import type { IGamePart } from "@satd/game";

import type { IGameReport } from "../../../core/types/game.type.ts";

import { EGamePart, EGameProblemCode } from "@satd/game";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TEST_REPORT } from "../../../test/report.ts";
import GamePart from "./GamePart.tsx";



/**
 * @description
 * Render the row of one thing the editor reads, as the report of the tests has it
 *
 * @param part - The thing
 * @param game - What is known of the game, the report of the tests unless given
 * @returns The row
 */
function mount(part: IGamePart["part"], game: IGameReport = TEST_REPORT): HTMLElement {
  render(<ul><GamePart part={game.parts.find(found => found.part === part)!} game={game} /></ul>);

  return screen.getByRole("listitem");
}

describe("a row of what was found of the game", () => {
  it("should name the thing, say where the game keeps it, and say whether it is the stock one", () => {
    const row = mount(EGamePart.FONT_DATA);

    expect(row.textContent).toContain("Glyph widths");
    expect(row.textContent).toContain("data/fonts.dat");
    expect(row.textContent).toContain("Modified");
    expect(row.dataset.state).toBe("found");
  });

  it("should say nothing more of a thing that was found whole", () => {
    expect(mount(EGamePart.FONT_SHEETS).querySelectorAll("p")).toHaveLength(0);
  });

  it("should say what is missing and what the editor does without it, in the words of the game package", () => {
    const row = mount(EGamePart.BUTTONS);

    expect(row.dataset.state).toBe("missing");
    expect(row.textContent).toContain("Missing");
    expect(row.textContent).toContain("models/pcbtns.txd was not found. The pictures of the buttons ~u~, ~d~, ~<~ and ~>~ cannot be drawn");
  });

  it("should count what was found of a thing some of which is missing, and say what is", () => {
    const row = mount(EGamePart.SPRITES);

    expect(row.dataset.state).toBe("partial");
    expect(row.textContent).toContain("2 files");
    expect(row.textContent).toContain("models/particle.txd was not found.");
  });

  it("should say what is wrong with a file that was found, in the words of the game package", () => {
    const problem = { code: EGameProblemCode.INVALID_FONT_DATA, path: "data/fonts.dat", message: "data/fonts.dat, line 4: The line holds 3 widths, and a row has 8." };
    const row = mount(EGamePart.FONT_DATA, { ...TEST_REPORT, data: null, problems: [problem] });

    expect(row.dataset.state).toBe("broken");
    expect(row.textContent).toContain("Not usable");
    expect(row.textContent).toContain(problem.message);
  });

  it("should say what is odd about a file that is used all the same, under the thing it is of and under no other", () => {
    const problem = { code: EGameProblemCode.INVALID_DICTIONARY, path: "models/txd/ld_test.txd", message: "models/txd/ld_test.txd is not a texture dictionary the game reads." };
    const game = { ...TEST_REPORT, problems: [problem] };

    expect(mount(EGamePart.SPRITES, game).textContent).toContain(problem.message);
  });
});
