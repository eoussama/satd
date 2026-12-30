import { validateDocument } from "@satd/model";
import { makeUnique } from "@satd/prefab";
import { describe, expect, it } from "vitest";

import { useGameStore } from "../../state/game.state.ts";
import { nest } from "../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { DEFAULT_SCREEN } from "../consts/screen.const.ts";
import { writeScript } from "../export/script.helper.ts";
import { createLayouter } from "../layout/layouter.helper.ts";
import { createProject, parseProject, serializeProject } from "../project/project.helper.ts";



/*
 * A project has its TextDraws whole: what writes the code, counts, checks and draws them has nothing to know of the prefabs they came from,
 * and all of it is the same whether this browser has those or not.
 */

describe("a document with copies of prefabs", () => {
  const document = editCopies(nest("a"), makePrefab(), 0, 200);
  const plain = makeUnique(document, document.groups.map(({ id }) => id));

  it("should be written as the very code the same groups are that are copies of nothing", () => {
    const write = ({ groups, textdraws }: typeof document): string => writeScript(textdraws, DEFAULT_EXPORT_SETTINGS, textdraws, groups).code;

    expect(plain.groups.some(({ copy }) => copy !== undefined)).toBe(false);
    expect(write(document)).toBe(write(plain));
  });

  it("should be drawn and checked as those are", () => {
    const draw = ({ textdraws }: typeof document): unknown => createLayouter().layout(textdraws, new Set(), useGameStore.getState().data, DEFAULT_SCREEN).list;

    expect(draw(document)).toEqual(draw(plain));
    expect(validateDocument(document)).toEqual(validateDocument(plain));
  });

  it("should be opened and saved as it is with no prefab there, and with a newer one", () => {
    const text = serializeProject(createProject(document));

    expect(parseProject(text)[1]?.document).toEqual(document);

    knowPrefabs(revisePrefab(makePrefab(), "label", { text: "Newer" }));

    expect(parseProject(text)[1]?.document).toEqual(document);
  });
});
