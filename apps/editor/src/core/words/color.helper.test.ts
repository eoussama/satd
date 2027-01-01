import type { TTextDrawInit } from "@satd/model";

import type { TWordColor } from "../enums/word-color.enum.ts";

import { createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EWordColor } from "../enums/word-color.enum.ts";
import { getDotColor, giveWordColor, isLight, readWordColors } from "./color.helper.ts";



/**
 * @description
 * A gold no code can write
 */
const GOLD = 0xF2C14EFF;

/**
 * @description
 * What has "You are wanted by the police" wrap before its fifth word
 */
const WRAPPED = { position: { x: 60, y: 150 }, letterSize: { x: 0.6, y: 2.4 }, textSize: { x: 260, y: 0 } };

/**
 * @description
 * Put a text in the document whose selected words stand between brackets
 *
 * @param marked - The text
 * @param init - What differs from a text that is wide enough for no line to wrap
 * @returns The TextDraw, and where the words are in it
 */
function put(marked: string, init: Partial<TTextDrawInit> = {}): Parameters<typeof readWordColors> {
  const textdraw = createTextDraw({ id: "a", name: "a", text: marked.replace(/[[\]]/g, ""), position: { x: 20, y: 100 }, textSize: { x: 1280, y: 1280 }, ...init });

  useDocumentStore.getState().change("Add", document => addTextDraw({ ...document, textdraws: [] }, textdraw));

  return [textdraw, [marked.indexOf("["), marked.indexOf("]") - 1]];
}

/**
 * @description
 * Press a dot for the selected words of a text, and write what comes of it
 *
 * @param marked - The text, with the words between brackets
 * @param dot - The dot
 * @param init - What differs from the text the tests are about
 * @returns The text, with the words between brackets, or what is said where they have no other color
 */
function give(marked: string, dot: TWordColor, init: Partial<TTextDrawInit> = {}): string {
  const { end, said, start, text } = giveWordColor(...put(marked, init), dot);

  return text === null ? said : `${text.slice(0, start)}[${text.slice(start, end)}]${text.slice(end)}`;
}

describe("the colors of the selected words", () => {
  beforeEach(() => {
    useDocumentStore.setState(useDocumentStore.getInitialState(), true);
  });

  describe("what the row shows", () => {
    it("should be the color all of the words have, and the shade of it", () => {
      expect(readWordColors(...put("one [two]"))).toMatchObject({ on: EWordColor.OWN, shade: null });
      expect(readWordColors(...put("one ~y~[two]"))).toMatchObject({ on: EWordColor.YELLOW, shade: { color: "y", lighter: 0 } });
      expect(readWordColors(...put("one ~r~~h~~h~[two]"))).toMatchObject({ on: EWordColor.RED, shade: { color: "r", lighter: 2 } });
    });

    it("should be none where the words have several, or one that no dot is", () => {
      expect(readWordColors(...put("[one ~y~two]"))).toMatchObject({ on: null, shade: null });
      expect(readWordColors(...put("~h~[one]", { color: GOLD }))).toMatchObject({ on: null, shade: null });
    });

    it("should be the color of the text where a code says the same, whatever the alpha", () => {
      expect(readWordColors(...put("~r~one ~w~[two]", { color: 0xE1E1E180 }))).toMatchObject({ on: EWordColor.OWN, own: 0xE1E1E180 });
    });

    it("should be a lighter color though the game has another one at the start of a line that wrapped", () => {
      const narrow = { letterSize: { x: 0.5, y: 2 }, position: { x: 100, y: 100 }, textSize: { x: 250, y: 0 }, outline: 1, shadow: 0 };
      const given = give("[one two three four five six seven]", EWordColor.RED, narrow);

      expect(given).toBe("~r~[one two three four five six seven]");

      const lighter = give(given, EWordColor.RED, narrow);

      expect(lighter).toContain("~r~~h~[one two");
      expect(readWordColors(...put(lighter, narrow))).toMatchObject({ on: EWordColor.RED, shade: { lighter: 1 } });
      expect(give(lighter, EWordColor.RED, narrow)).toContain("~r~~h~~h~[one two");
    });

    it("should be nothing where no letter is selected", () => {
      expect(readWordColors(...put("one[ ]two"))).toBeNull();
      expect(readWordColors(...put("one[~n~]two"))).toBeNull();
      expect(readWordColors(...put("one[ ]"))).toBeNull();
    });

    it("should say what the rest turns to before a dot is pressed, only where it cannot have its color back", () => {
      expect(readWordColors(...put("one [two] three", { color: GOLD }))?.note).toBe("The rest turns yellow: the game has no way back to this text's own color.");
      expect(readWordColors(...put("one [two] three", { color: 0xC0C0C0FF }))?.note).toBe("The rest turns white: the game has no way back to this text's own color.");
      expect(readWordColors(...put("one [two] three", { color: 0xFF5500FF }))?.note).toBe("The rest turns light red: the game has no way back to this text's own color.");
      expect(readWordColors(...put("one [two] three"))?.note).toBeNull();
      expect(readWordColors(...put("one [two]", { color: GOLD }))?.note).toBeNull();
      expect(readWordColors(...put("one [two] ~g~three", { color: GOLD }))?.note).toBeNull();
    });

    it("should tell whether the words can have the color of the text", () => {
      expect(readWordColors(...put("~r~[one] two", { color: GOLD }))?.hasOwn).toBe(true);
      expect(readWordColors(...put("~r~one [two]", { color: GOLD }))?.hasOwn).toBe(false);
      expect(readWordColors(...put("~r~one [two]"))?.hasOwn).toBe(true);
      // A light red is to be had again behind another color, but not by a word that starts a line.
      expect(readWordColors(...put("You are ~g~wanted by the [police]", { ...WRAPPED, color: 0xFF252BFF }))?.hasOwn).toBe(true);
      expect(readWordColors(...put("You are ~g~wanted by [the] police", { ...WRAPPED, color: 0xFF252BFF }))?.hasOwn).toBe(false);
    });

    it("should go by what the texts before it leave in the font buffer of the game, which tells whether an outlined line hands its color on", () => {
      const words = put("~r~~h~a~n~[b]", { outline: 1, shadow: 0 });

      expect(readWordColors(...words)).toMatchObject({ on: EWordColor.RED, shade: { lighter: 2 } });
      useDocumentStore.getState().change("Add", document => ({ ...document, textdraws: [createTextDraw({ id: "b", name: "b", text: "before" }), ...document.textdraws] }));
      expect(readWordColors(...words)).toMatchObject({ on: EWordColor.WHITE, shade: { lighter: 1 } });
    });

    it("should tell whether another press makes the words lighter, which black never is, nor a word the game has no lighter color for where it stands", () => {
      const isLighter = (marked: string, init: Partial<TTextDrawInit> = {}): boolean | undefined => readWordColors(...put(marked, init))?.hasLighter;

      expect(isLighter("one ~r~[two]")).toBe(true);
      expect(isLighter("one ~p~~h~~h~[two]")).toBe(true);
      expect(isLighter("one ~l~[two]")).toBe(false);
      expect(isLighter("one [two]")).toBe(false);
      expect(isLighter("[one ~r~two]")).toBe(false);
      expect(isLighter("You are wanted by ~p~[the] ~w~police", WRAPPED)).toBe(true);
    });

    it("should say that a word which starts a line can turn another shade, where one of the dots has it do so", () => {
      const note = "A word that starts a line can turn another shade: the game has not every one there.";
      const pink = { ...WRAPPED, color: 0xFF252BFF };

      expect(readWordColors(...put("You are [wanted] by the police", pink))?.note).toBe(note);
      expect(readWordColors(...put("You are wanted by the [police]", pink))?.note).toBeNull();
      expect(readWordColors(...put("You are [wanted] by the police", { ...pink, textSize: { x: 1280, y: 0 } }))?.note).toBeNull();
      expect(readWordColors(...put("You are [wanted] by the police", WRAPPED))?.note).toBeNull();
    });

    it("should be blocked by a tilde alone, and say so", () => {
      expect(readWordColors(...put("50% ~off [now]"))).toMatchObject({ isBlocked: true, on: null, note: "A ~ begins a code and needs another to end it." });
    });
  });

  describe("what a dot does", () => {
    it("should give the words its color, and with each press the next lighter shade, and start over after the last", () => {
      let text = "one [two] three";
      const seen = Array.from({ length: 4 }, () => text = give(text, EWordColor.PURPLE));

      expect(seen).toEqual(["one ~p~[two] ~w~three", "one ~p~~h~[two] ~w~three", "one ~p~~h~~h~[two] ~w~three", "one ~p~[two] ~w~three"]);
    });

    it("should make white pure white and back, though the text is white by itself, and leave black black", () => {
      expect(give("one [two] three", EWordColor.WHITE)).toBe("one ~h~[two] ~w~three");
      expect(give("one ~h~[two] ~w~three", EWordColor.WHITE)).toBe("one [two] three");
      expect(give("one ~l~[two]", EWordColor.BLACK)).toBe("one ~l~[two]");
    });

    it("should pass by a shade the game has not for a word that starts a line, and never do nothing with a press", () => {
      let text = "You are wanted by [the] police";
      const seen = Array.from({ length: 4 }, () => text = give(text, EWordColor.PURPLE, WRAPPED));

      expect(seen).toEqual(["You are wanted by ~p~[the] ~w~police", "You are wanted by ~p~~h~[the] ~w~police", "You are wanted by ~p~[the] ~w~police", "You are wanted by ~p~~h~[the] ~w~police"]);
      // That ~h~ counts twice, for the game writes it once more where the line starts.
      expect(readWordColors(...put(text, WRAPPED))).toMatchObject({ on: EWordColor.PURPLE, shade: { lighter: 2 }, hasLighter: true });
    });

    it("should give the color of the text back", () => {
      expect(give("one ~p~[two] ~w~three", EWordColor.OWN)).toBe("one [two] three");
      expect(give("~r~one [two]", EWordColor.OWN, { color: GOLD })).toBe("The text's own color, which the game has no way back to here");
    });

    it("should leave the spaces at the end of a text, which are not sent, where they are", () => {
      expect(give("one [two]  ", EWordColor.RED)).toBe("one ~r~[two]  ");
      expect(give("one [two  ]", EWordColor.RED)).toBe("one ~r~[two  ]");
    });

    it("should say what the words have, in a whole sentence", () => {
      const said = (marked: string, dot: TWordColor): string => giveWordColor(...put(marked), dot).said;

      expect(said("one [two]", EWordColor.GREEN)).toBe("The words are green.");
      expect(said("one ~g~[two]", EWordColor.GREEN)).toBe("The words are a lighter green.");
      expect(said("one ~g~[two]", EWordColor.OWN)).toBe("The words have the text's own color.");
    });

    it("should tell whether the words had the color of the dot already, which one has of a shade as well", () => {
      const wasOn = (marked: string, dot: TWordColor): boolean => giveWordColor(...put(marked), dot).wasOn;

      expect([wasOn("one [two]", EWordColor.OWN), wasOn("one ~g~[two]", EWordColor.GREEN), wasOn("one ~g~~h~[two]", EWordColor.GREEN)]).toEqual([true, true, true]);
      expect([wasOn("one [two]", EWordColor.WHITE), wasOn("one ~g~[two]", EWordColor.OWN), wasOn("[one ~g~two]", EWordColor.GREEN)]).toEqual([false, false, false]);
    });

    it("should not make a text longer than the game takes one, and say how long it would be", () => {
      expect(give(`[one] ${"a".repeat(793)}`, EWordColor.RED)).toBe("That would be 803 characters, and the game takes 799.");
      expect(give(`[one] ~k~~GO_LEFT~${"a".repeat(236)}`, EWordColor.RED)).toBe("That would be 258 characters, and with a key in it the game takes 255.");
      expect(give("~k~~GO_LEFT~ ma[k]e", EWordColor.RED)).toBe("The game would lose some of the letters with a color there.");
    });
  });

  it("should have a dark line over a light color, and a light one over a dark color", () => {
    expect([GOLD, 0xE1E1E1FF, 0xFFFFFF00, 0x00FF00FF].map(isLight)).toEqual([true, true, true, true]);
    expect([0x000000FF, 0xB4191DFF, 0x323C7FFF, 0x161D2EFF].map(isLight)).toEqual([false, false, false, false]);
  });

  it("should draw each dot in the very color of the game, in the shade that is on, and that of the text solid", () => {
    const colors = { own: 0xF2C14E00, on: EWordColor.RED, shade: { color: EWordColor.RED, lighter: 1 } } as const;

    expect(getDotColor(EWordColor.OWN, colors)).toBe(GOLD);
    expect(getDotColor(EWordColor.RED, colors)).toBe(0xFF252BFF);
    expect(getDotColor(EWordColor.YELLOW, colors)).toBe(0xE2C063FF);
  });
});
