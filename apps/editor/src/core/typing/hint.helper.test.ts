import { describe, expect, it } from "vitest";

import { typed } from "../../test/typing.ts";
import { describeTyping } from "./hint.helper.ts";



/**
 * @description
 * Say what there is to know of a text with the caret where a bar stands in it
 *
 * @param marked - What its field holds, with the bar
 * @returns What is said first
 */
function say(marked: string): string {
  const caret = marked.replaceAll("\n", "~n~").indexOf("|");

  return describeTyping(typed(marked.replace("|", ""), caret)).first;
}

describe("what is said while a text is typed", () => {
  it("should be how it is done while there is nothing else to say", () => {
    expect(describeTyping(typed("Item", 2))).toEqual({ first: "Type the text.", more: "Enter for a new line, Esc when you are done." });
    expect(say("~r~It|em")).toBe("Type the text.");
    expect(say("Item\n|")).toBe("Type the text.");
    expect(say("|")).toBe("Type the text.");
  });

  it("should be what the code at the caret does, and how it is taken out", () => {
    expect(describeTyping(typed("~w~shop", 3))).toEqual({ first: "~w~ makes what comes after it white.", more: "Backspace selects it, and takes it out when pressed again." });
    expect(say("|~r~Item")).toBe("~r~ makes what comes after it red.");
    expect(["g", "b", "y", "p", "s", "l", "R"].map(letter => say(`~${letter}~|`).split(" ").at(-1))).toEqual(["green.", "blue.", "yellow.", "purple.", "white.", "black.", "red."]);
    expect(say("~h~|")).toBe("~h~ makes what comes after it lighter.");
    expect(say("~u~|")).toBe("~u~ shows a button.");
    expect(say("~N~|")).toBe("~N~ begins a new line.");
    expect(say("~z~|")).toBe("~z~ does nothing in the game.");
    expect(say("~L~|")).toBe("~L~ does nothing in the game.");
  });

  it("should be what a key shows, by whether the game knows the action", () => {
    expect(say("~k~~PED_JUMPING~|")).toBe("~k~~PED_JUMPING~ shows the key the player has for it.");
    expect(say("~k~~JUMP~|")).toBe("~k~~JUMP~ names no action of the game, so no key shows for it.");
    expect(say("~k~|")).toBe("~k~ shows a key once the name of an action follows it, such as ~PED_JUMPING~.");
  });

  it("should be what the code does that was gone over, where there is one on each side, and the one that is selected", () => {
    expect(say("~r~|~g~")).toBe("~r~ makes what comes after it red.");
    expect(describeTyping(typed("~r~~g~", 3, 6)).first).toBe("~g~ makes what comes after it green.");
    expect(describeTyping(typed("~r~~g~", 0, 6)).first).toBe("Type the text.");
  });

  it("should be that the game has no such character, by its number where it does not show", () => {
    expect(say("Hi \u{1F642}|")).toBe("The game has no \u{1F642} and leaves it out.");
    expect(say("Hi\u200B|")).toBe("The game has no U+200B and leaves it out.");
  });

  it("should be what a code needs that is only begun", () => {
    expect(describeTyping(typed("Item ~y", 7))).toEqual({ first: "~y is a code once another ~ ends it.", more: "A color, a button or a key of the game." });
  });

  it("should be what is wrong with the text before what is at the caret", () => {
    expect(describeTyping(typed("~r~50% ~off day", 3))).toEqual({ first: "A ~ begins a code and needs another to end it.", more: "The game shows an error in place of the text until it has one." });
    expect(describeTyping(typed("Item ~y", 0, 7)).first).toBe("A ~ begins a code and needs another to end it.");
    expect(describeTyping(typed("A".repeat(812)))).toEqual({ first: "The game takes 799 characters, and this has 812.", more: "It shows nothing of a longer text." });
    expect(say(`~k~~PED_DUCK~${"A".repeat(287)}|`)).toBe("With a key in it the game takes 255 characters, and this has 300.");
    expect(describeTyping(typed("*Item", 1))).toEqual({ first: "The game shows nothing of a text that begins with *.", more: "Put something before it." });
  });
});
