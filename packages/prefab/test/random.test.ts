import type { IDocument, ITextDraw } from "@satd/model";

import type { IPrefab } from "../src/index.ts";

import { createTextDraw, DEFAULT_TEXTDRAW, EOwnField, groupMembers, lowerMembers, moveTextDraw, raiseMembers, settleGroups, ungroupMembers } from "@satd/model";
import { describe, expect, it } from "vitest";

import { countVersion, createPrefab, listChanges, listUnlike, placeParts, putBack, readParts, scaleNumbers, trackCopies, updateCopies } from "../src/index.ts";
import { draw, hold, nameIn, put, tell } from "./fixtures/prefab.fixture.ts";



/**
 * @description
 * Make what draws numbers by chance, the same ones each time for the same seed
 *
 * @param seed - Where it begins
 * @returns Gives a whole number from 0 to below the one it is given
 */
function createBelow(seed: number): (limit: number) => number {
  let state = seed + 1;

  return (limit) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;

    return Math.floor(state / 2_147_483_648 * limit);
  };
}

/**
 * @description
 * Do something to a document by chance that a user can do: change, move, take out, put in, arrange, group or ungroup some of it
 *
 * @param document - The document
 * @param below - Draws the numbers
 * @param name - What is new in it is called
 * @returns The document after that
 */
function disturb(document: IDocument, below: (limit: number) => number, name: string): IDocument {
  const { groups, textdraws } = document;
  const target = textdraws[below(textdraws.length)];
  const change = (edit: (textdraw: ITextDraw) => ITextDraw): IDocument => ({ ...document, textdraws: textdraws.map(textdraw => textdraw === target ? edit(textdraw) : textdraw) });
  const picked = { groups: [], textdraws: [target?.id ?? ""] };

  switch (below(11)) {
    case 0: return change(textdraw => ({ ...textdraw, color: below(100) }));

    case 1: return change(textdraw => ({ ...textdraw, text: `${below(100)}` }));

    case 2: return change(textdraw => moveTextDraw(textdraw, { x: below(20) - 10, y: below(20) - 10 }));

    case 3: return { ...document, textdraws: textdraws.map(textdraw => moveTextDraw(textdraw, { x: 7, y: 3 })) };

    case 4: return textdraws.length < 3 ? document : settleGroups({ ...document, textdraws: textdraws.filter(textdraw => textdraw !== target) });

    case 5: return settleGroups({ ...document, textdraws: textdraws.flatMap(textdraw => textdraw === target ? [textdraw, createTextDraw({ id: name, name, group: textdraw.group, position: { x: below(600), y: below(400) } })] : [textdraw]) });

    case 6: return below(2) === 0 ? raiseMembers(document, picked) : lowerMembers(document, picked);

    // Only one of the two numbers is typed over: where it is, or where its lines wrap.
    case 7: return change(textdraw => ({ ...textdraw, position: { ...textdraw.position, x: textdraw.position.x + below(20) - 10 } }));

    case 8: return change(textdraw => textdraw.textSize.x === DEFAULT_TEXTDRAW.textSize.x ? textdraw : { ...textdraw, textSize: { ...textdraw.textSize, x: textdraw.textSize.x + below(20) - 10 } });

    case 9: return groupMembers(document, { groups: [], textdraws: [target?.id ?? "", textdraws[below(textdraws.length)]?.id ?? ""] }, { id: name, name });

    default: return ungroupMembers(document, groups.filter(({ copy }) => copy === undefined).slice(-1).map(({ id }) => id));
  }
}

/**
 * @description
 * Check that a copy has everything as its prefab has it but what it says is its own
 *
 * @param document - The document
 * @param prefab - The prefab
 */
function expectFollowed(document: IDocument, prefab: IPrefab): void {
  for (const [id, { textdraws }] of readParts(document)) {
    const { copy } = document.groups.find(group => group.id === id)!;
    const placed = placeParts(prefab, copy!, scaleNumbers).filter(textdraw => !copy!.without.includes(textdraw.id));

    expect([...textdraws.keys()].sort()).toEqual(placed.map(textdraw => textdraw.id).sort());

    for (const textdraw of placed) {
      const part = textdraws.get(textdraw.id)!;
      const fields = Object.values(EOwnField).filter(field => part.own?.includes(field) !== true && field !== EOwnField.TEXT_SIZE);
      const read = (from: ITextDraw) => fields.map(field => field === EOwnField.POSITION ? [from.position.x.toFixed(2), from.position.y.toFixed(2)] : { ...from.preview, ...from }[field]);

      expect(read(part)).toEqual(read(textdraw));

      // Its lines are as wide as in the prefab wherever it was put, but where that is its own.
      if (part.own?.includes(EOwnField.TEXT_SIZE) !== true) {
        const width = ({ position, textSize }: ITextDraw): number => textdraw.textSize.x === DEFAULT_TEXTDRAW.textSize.x ? textSize.x : textSize.x - position.x;

        expect(width(part)).toBeCloseTo(width(textdraw), 2);
        expect(part.textSize.y).toBeCloseTo(textdraw.textSize.y, 2);
      }
    }
  }
}

/**
 * @description
 * Check that no copy is said to be other than its prefab where the two are of other versions and nothing else, whichever is the later one
 *
 * @param document - The document, in which every copy follows the prefab
 * @param prefab - The prefab
 */
function expectAlike(document: IDocument, prefab: IPrefab): void {
  const { document: { textdraws }, version } = prefab;

  for (const other of textdraws.length === 0 ? [] : [version - 1, version + 1]) {
    expect([...listUnlike(document, { ...prefab, version: other, shaped: other })]).toEqual([]);
  }
}

describe("a copy and its prefab, each changed by chance", () => {
  it("should be alike in everything that is not the copy's own, and lose nothing of what is", () => {
    for (let seed = 0; seed < 120; seed++) {
      const below = createBelow(seed);
      let prefab = createPrefab(draw(hold("card", { id: "back", name: "back" }, hold("row", { id: "name", name: "name", position: { x: 20, y: 9 }, textSize: { x: 80, y: 10 } }, { id: "price", name: "price", position: { x: 90.5, y: 9 }, textSize: { x: 140, y: 10 } }), { id: "buy", name: "buy", position: { x: 50, y: 40 } })), "card", { id: "p", name: "Card", now: 1 });
      let screen = put(put(draw({ id: "a", name: "a" }), prefab), prefab, { x: 200.3, y: 50 });

      for (let round = 0; round < 6; round++) {
        screen = trackCopies(screen, disturb(screen, below, `s${round}`));

        const { document } = prefab;
        const changed = disturb(document, below, `p${round}`);

        prefab = { ...prefab, document: changed, ...countVersion(prefab, document, changed, round + 2) };

        const followed = updateCopies(screen, prefab, nameIn(screen));
        const kept = (of: IDocument): Array<string> => of.textdraws.filter(({ part }) => part === undefined).map(({ id }) => id).sort();

        expect(settleGroups(followed), `${seed}`).toBe(followed);
        expect(kept(followed), `${seed}`).toEqual(kept(screen));
        // Following is nothing that was done to the copy.
        expect(trackCopies(screen, followed), `${seed}`).toBe(followed);
        expect(updateCopies(followed, prefab, nameIn(followed))).toBe(followed);
        expectFollowed(followed, prefab);
        expectAlike(followed, prefab);
        screen = followed;
      }

      const [group] = screen.groups;

      if (group?.copy !== undefined && prefab.document.textdraws.length > 0) {
        const back = putBack(screen, group.id, prefab, nameIn(screen), listChanges(screen, group.id));

        expect(listChanges(trackCopies(screen, back), group.id), `${seed}`).toEqual([]);
        expect(tell(settleGroups(back))).toBe(tell(back));
      }
    }
  });
});
