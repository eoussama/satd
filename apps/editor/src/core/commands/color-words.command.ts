import type { ICommand } from "../types/command.type.ts";

import { useWordsStore } from "../../state/words.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Take the keys to the row of dots that colors the words that are selected, in a text that is typed on the canvas or in its field in the properties.
 * The arrow keys go along it, Enter gives the words a color, and Escape goes back to the text. It has no shortcut of its own:
 * each that is left is one of some browser or some system, and would be missed while somebody types.
 */
export const colorWordsCommand: ICommand = {
  id: ECommand.COLOR_WORDS,
  title: "Color the selected words",
  words: "highlight, text color, part of a text, red, green, blue, yellow, purple, white, black, lighter, code",
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: true,
  repeats: false,
  isAvailable: () => useWordsStore.getState().goTo !== null,
  run: () => useWordsStore.getState().goTo?.(),
};
