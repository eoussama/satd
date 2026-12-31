import { createDocument, createTextDraw, MAX_NAME_LENGTH } from "@satd/model";
import { describe, expect, it, vi } from "vitest";

import { checkName, findFreeName, nameCopies, renameTextDraw } from "./name.helper.ts";



describe("a free name", () => {
  describe("for a new TextDraw", () => {
    it("should be TextDraw1 in a document without TextDraws", () => {
      expect(findFreeName(new Set())).toBe("TextDraw1");
    });

    it("should take the first number that no TextDraw has", () => {
      expect(findFreeName(new Set(["TextDraw1", "TextDraw2"]))).toBe("TextDraw3");
      expect(findFreeName(new Set(["TextDraw1", "TextDraw3"]))).toBe("TextDraw2");
      expect(findFreeName(new Set(["TextDraw2", "Speedo"]))).toBe("TextDraw1");
    });
  });

  describe("for a copy", () => {
    it("should take the number after the one the name ends in", () => {
      expect(findFreeName(new Set(["TextDraw1"]), "TextDraw1")).toBe("TextDraw2");
      expect(findFreeName(new Set(["Line09"]), "Line09")).toBe("Line10");
    });

    it("should take 2 after a name that ends in no number", () => {
      expect(findFreeName(new Set(["Speedo"]), "Speedo")).toBe("Speedo2");
    });

    it("should go on to the first number that no TextDraw has", () => {
      expect(findFreeName(new Set(["Speedo", "Speedo2", "Speedo3"]), "Speedo")).toBe("Speedo4");
      expect(findFreeName(new Set(["TextDraw1", "TextDraw2", "TextDraw4"]), "TextDraw1")).toBe("TextDraw3");
    });

    it("should not go back to a number below the one the name ends in", () => {
      expect(findFreeName(new Set(["TextDraw5"]), "TextDraw5")).toBe("TextDraw6");
    });

    it("should call a copy of a name that is only a number after the stem of new TextDraws", () => {
      expect(findFreeName(new Set(["7"]), "7")).toBe("TextDraw8");
    });

    it("should count only the last nine digits of a name that ends in more", () => {
      expect(findFreeName(new Set(), "A1234567890")).toBe("A1234567891");
    });
  });

  describe("for many copies made at once", () => {
    it("should find the names it finds one search at a time, when the searches share what they found", () => {
      const likes = ["Line1", "Line2", "Speedo", "Line1", "Line4", "Speedo", "Line2", "Fuel9"];
      const alone = new Set(["Line1", "Line2", "Line4", "Line5", "Speedo", "Speedo2", "Fuel9"]);
      const shared = new Set(alone);
      const skips = new Map<string, number>();

      for (const like of likes) {
        const name = findFreeName(alone, like);

        expect(findFreeName(shared, like, skips)).toBe(name);

        alone.add(name);
        shared.add(name);
      }

      expect([...shared].slice(-likes.length)).toEqual(["Line3", "Line6", "Speedo3", "Line7", "Line8", "Speedo4", "Line9", "Fuel10"]);
    });

    it("should be one a Pawn variable can have, however long the name of what is copied is", () => {
      const longest = "a".repeat(MAX_NAME_LENGTH);
      const first = findFreeName(new Set([longest]), longest);
      const ten = "b".repeat(MAX_NAME_LENGTH - 1);

      expect(first).toBe(`${"a".repeat(MAX_NAME_LENGTH - 1)}2`);
      expect(findFreeName(new Set([longest, first]), longest)).toBe(`${"a".repeat(MAX_NAME_LENGTH - 1)}3`);
      expect(findFreeName(new Set([`${ten}9`]), `${ten}9`)).toBe(`${"b".repeat(MAX_NAME_LENGTH - 2)}10`);
    });

    it("should not walk again the numbers an earlier search found taken", () => {
      const taken = new Set(Array.from({ length: 1000 }, (_, index) => `TextDraw${index + 1}`));
      const has = vi.spyOn(taken, "has");
      const skips = new Map<string, number>();

      for (let number = 1; number <= 1000; number += 1) {
        taken.add(findFreeName(taken, `TextDraw${number}`, skips));
      }

      expect(taken.has("TextDraw2000")).toBe(true);
      expect(taken.size).toBe(2000);
      expect(has.mock.calls.length).toBeLessThan(10_000);
    });
  });
});

const DOCUMENT = createDocument({
  name: "Untitled",
  textdraws: [
    createTextDraw({ id: "a", name: "Frame" }),
    createTextDraw({ id: "b", name: "Needle" }),
    createTextDraw({ id: "c", name: "Speed" }),
  ],
});

describe("the names of copies of what belongs together", () => {
  it("should end in the same number for each copy, the first that is free for all of it", () => {
    expect(nameCopies(new Set(["slot_box", "slot_icon", "slot_price"]), ["slot_box", "slot_icon", "slot_price"], 2)).toEqual([["slot_box2", "slot_icon2", "slot_price2"], ["slot_box3", "slot_icon3", "slot_price3"]]);
    expect(nameCopies(new Set(["icon", "price", "price2", "icon4"]), ["icon", "price"], 3)).toEqual([["icon3", "price3"], ["icon5", "price5"], ["icon6", "price6"]]);
  });

  it("should go on from the number that is there, the greatest one where there are several", () => {
    expect(nameCopies(new Set(["row_1"]), ["row_1"], 3)).toEqual([["row_2"], ["row_3"], ["row_4"]]);
    expect(nameCopies(new Set(["icon", "price3"]), ["icon", "price3"], 2)).toEqual([["icon4", "price4"], ["icon5", "price5"]]);
  });

  it("should go on in order for what differs by its number alone, and have one number for the rest", () => {
    expect(nameCopies(new Set(["btn1", "btn2", "btn3"]), ["btn1", "btn2", "btn3"], 2)).toEqual([["btn4", "btn5", "btn6"], ["btn7", "btn8", "btn9"]]);
    expect(nameCopies(new Set(["title", "btn1", "btn2"]), ["title", "btn1", "btn2"], 2)).toEqual([["title2", "btn3", "btn4"], ["title3", "btn5", "btn6"]]);
  });

  it("should tell long names apart by what is left of them beside the number, and lose the end of the word and never the number", () => {
    const [one, other] = [`${"a".repeat(MAX_NAME_LENGTH - 1)}b`, `${"a".repeat(MAX_NAME_LENGTH - 1)}c`];
    const short = `${"d".repeat(MAX_NAME_LENGTH - 2)}`;
    const cut = "a".repeat(MAX_NAME_LENGTH - 1);

    expect(nameCopies(new Set([one, other, short]), [one, other, short], 2)).toEqual([[`${cut}2`, `${cut}3`, `${short}2`], [`${cut}4`, `${cut}5`, `${short}3`]]);
  });

  it("should part two words once the number grows by a digit they have no room for", () => {
    const [one, other] = [`${"a".repeat(MAX_NAME_LENGTH - 2)}b`, `${"a".repeat(MAX_NAME_LENGTH - 2)}c`];
    const names = nameCopies(new Set([one, other]), [one, other], 12);

    expect(names[7]).toEqual([`${one}9`, `${other}9`]);
    expect(names[8]).toEqual([`${"a".repeat(MAX_NAME_LENGTH - 2)}10`, `${"a".repeat(MAX_NAME_LENGTH - 2)}11`]);
    expect(new Set(names.flat()).size).toBe(24);
    expect(names.flat().every(name => name.length <= MAX_NAME_LENGTH)).toBe(true);
  });

  it("should find the number after a very large one at once", () => {
    expect(nameCopies(new Set(["a999999999", "b"]), ["a999999999", "b"], 1)).toEqual([["a1000000000", "b1000000000"]]);
  });

  it("should be none for nothing, and for no copy", () => {
    expect(nameCopies(new Set(["a"]), [], 2)).toEqual([[], []]);
    expect(nameCopies(new Set(["a"]), ["a"], 0)).toEqual([]);
  });
});

describe("the name a TextDraw would take", () => {
  it("should be fine when no other TextDraw has it", () => {
    expect(checkName(DOCUMENT, "a", "Dial")).toBeNull();
  });

  it("should be fine when it is the name the TextDraw already has", () => {
    expect(checkName(DOCUMENT, "b", "Needle")).toBeNull();
  });

  it("should be refused when another TextDraw has it, whichever of the two comes first in the document", () => {
    expect(checkName(DOCUMENT, "a", "Speed")).toBe("Another TextDraw is named Speed.");
    expect(checkName(DOCUMENT, "c", "Frame")).toBe("Another TextDraw is named Frame.");
  });

  it("should be told apart by case, as Pawn tells its variables", () => {
    expect(checkName(DOCUMENT, "a", "speed")).toBeNull();
  });

  it("should not count the spaces around it", () => {
    expect(checkName(DOCUMENT, "a", "  Dial ")).toBeNull();
    expect(checkName(DOCUMENT, "a", " Speed  ")).toBe("Another TextDraw is named Speed.");
  });

  it("should be refused when no Pawn variable can have it, as the model tells and in fewer words than it", () => {
    for (const name of ["My frame", "1st", "new", "_", "a".repeat(MAX_NAME_LENGTH + 1)]) {
      expect(checkName(DOCUMENT, "a", name)).toBe("A name has letters, digits, _ and @, starts with a letter or _, is 31 characters long at most, and is no word of Pawn, such as new.");
      expect(renameTextDraw(DOCUMENT, "a", name)[0]).toBe(DOCUMENT);
    }

    expect(checkName(DOCUMENT, "a", "a".repeat(MAX_NAME_LENGTH))).toBeNull();
  });

  it("should be refused when it is empty, or only spaces", () => {
    expect(checkName(DOCUMENT, "a", "")).toBe("A TextDraw needs a name.");
    expect(checkName(DOCUMENT, "a", "   ")).toBe("A TextDraw needs a name.");
  });
});

describe("renaming a TextDraw", () => {
  it("should give it the name, without the spaces around it, and leave the others as they are", () => {
    const [renamed, id] = renameTextDraw(DOCUMENT, "b", " Hand ");

    expect(renamed.textdraws.map(textdraw => textdraw.name)).toEqual(["Frame", "Hand", "Speed"]);
    expect(renamed.textdraws[0]).toBe(DOCUMENT.textdraws[0]);
    expect(renamed.textdraws[2]).toBe(DOCUMENT.textdraws[2]);
    expect(id).toBe("b");
  });

  it("should give it the id the new name gives when it had the one the old name gave", () => {
    const document = createDocument({ name: "Untitled", textdraws: [createTextDraw({ id: "Needle", name: "Needle" }), createTextDraw({ id: "Hand", name: "Dial" })] });
    const [renamed, id] = renameTextDraw(document, "Needle", "Speed");
    const [taken, other] = renameTextDraw(document, "Needle", "Hand");

    expect(renamed.textdraws.map(textdraw => textdraw.id)).toEqual(["Speed", "Hand"]);
    expect(id).toBe("Speed");
    expect(taken.textdraws.map(textdraw => textdraw.id)).toEqual(["Hand#2", "Hand"]);
    expect(other).toBe("Hand#2");
  });

  it("should be the same document when the name is refused", () => {
    expect(renameTextDraw(DOCUMENT, "b", "Speed")).toEqual([DOCUMENT, "b"]);
    expect(renameTextDraw(DOCUMENT, "b", " ")[0]).toBe(DOCUMENT);
  });

  it("should be the same document when the TextDraw has the name already, or is not in the document", () => {
    expect(renameTextDraw(DOCUMENT, "b", "Needle")[0]).toBe(DOCUMENT);
    expect(renameTextDraw(DOCUMENT, "z", "Dial")[0]).toBe(DOCUMENT);
  });
});
