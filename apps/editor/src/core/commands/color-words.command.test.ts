import { describe, expect, it, vi } from "vitest";

import { useWordsStore } from "../../state/words.state.ts";
import { explainCommand } from "../command-menu/reason.helper.ts";
import { ECommand } from "../enums/command.enum.ts";
import { colorWordsCommand } from "./color-words.command.ts";
import { runCommand } from "./command.helper.ts";



describe("the command that colors the selected words", () => {
  it("should take the keys to the dots while words are selected in a text, and say that none are otherwise", () => {
    const goTo = vi.fn();

    expect(runCommand(ECommand.COLOR_WORDS)).toBe(false);
    expect(explainCommand(colorWordsCommand)).toBe("No words of a text are selected");

    useWordsStore.getState().offer(goTo);
    expect(runCommand(ECommand.COLOR_WORDS)).toBe(true);
    expect(goTo).toHaveBeenCalledOnce();
  });
});
