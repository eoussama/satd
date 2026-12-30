import type { TNullable } from "@eoussama/core";
import type { IDocument, IGroup, ITextDraw } from "@satd/model";

import { createDocument, createTextDraw, EFont, EScope } from "@satd/model";
import { useDocumentStore } from "../state/document.state.ts";



/**
 * @description
 * Something of a document of the tests: a TextDraw by its name, or groups by their names, each with what is in it.
 * The name of a TextDraw is its id too, and so is that of a group. One whose name starts with "p" is per-player.
 */
export type TNest = string | { readonly [group: string]: ReadonlyArray<TNest> };

/**
 * @description
 * Make a document of sprites in groups. The first is at the left, and each after it 100 units further: 50 units wide, 50 high and 100 down.
 *
 * @param members - What stands in it, in the drawing order
 * @returns The document
 */
export function nest(...members: ReadonlyArray<TNest>): IDocument {
  const groups: Array<IGroup> = [];
  const textdraws: Array<ITextDraw> = [];

  /**
   * @description
   * Add what stands somewhere
   *
   * @param inside - What stands there
   * @param group - The group it is in, or null for none
   */
  function add(inside: ReadonlyArray<TNest>, group: TNullable<string>): void {
    for (const member of inside) {
      if (typeof member !== "string") {
        for (const [name, inner] of Object.entries(member)) {
          groups.push({ id: name, name, group });
          add(inner, name);
        }

        continue;
      }

      textdraws.push(createTextDraw({
        id: member,
        name: member,
        group,
        scope: member.startsWith("p") ? EScope.PLAYER : EScope.GLOBAL,
        font: EFont.SPRITE,
        text: "hud:radardisc",
        position: { x: textdraws.length * 100, y: 100 },
        textSize: { x: 50, y: 50 },
      }));
    }
  }

  add(members, null);

  return createDocument({ name: "Test", groups, textdraws });
}

/**
 * @description
 * Edit such a document, with nothing selected
 *
 * @param members - What stands in it, in the drawing order
 * @returns The document
 */
export function editNest(...members: ReadonlyArray<TNest>): IDocument {
  const document = nest(...members);

  useDocumentStore.getState().open(document);

  return document;
}

/**
 * @description
 * Tell how a document is grouped, the way nest is given it
 *
 * @param document - The document, that of the store unless given
 * @returns What stands in it, in the drawing order of what is in no group. Groups are told by their names.
 */
export function toNest(document: IDocument = useDocumentStore.getState().history.present.state): Array<TNest> {
  /**
   * @description
   * Tell what stands somewhere
   *
   * @param around - The group, or null for what is in none
   * @returns What does
   */
  const list = (around: TNullable<string>): Array<TNest> => {
    const listed = new Set<string>();

    return document.textdraws.flatMap((textdraw): Array<TNest> => {
      if (textdraw.group === around) {
        return [textdraw.name];
      }

      let group = document.groups.find(({ id }) => id === textdraw.group);

      while (group !== undefined && group.group !== around) {
        const outer = group.group;

        group = document.groups.find(({ id }) => id === outer);
      }

      if (group === undefined || listed.has(group.id)) {
        return [];
      }

      listed.add(group.id);

      return [{ [group.name]: list(group.id) }];
    });
  };

  return list(null);
}
