import type { TNest } from "../../test/groups.ts";
import { MAX_GROUP_DEPTH } from "@satd/model";

import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { nest } from "../../test/groups.ts";
import { findEntered, readEntered } from "./entered.helper.ts";
import { toGroupUnit, toTextDrawUnit } from "./unit.helper.ts";



describe("the group that was gone into", () => {
  const document = nest("a", { Card: ["b", { Buttons: ["c", "d"] }, { Icon: ["e"] }] });

  it("should be the one what is selected stands in, which a group that is selected as one is not", () => {
    expect(findEntered(document, [toTextDrawUnit("b")])).toBe("Card");
    expect(findEntered(document, [toTextDrawUnit("c"), toTextDrawUnit("d")])).toBe("Buttons");
    expect(findEntered(document, [toGroupUnit("Buttons")])).toBe("Card");
    expect(findEntered(document, [toGroupUnit("Card")])).toBeNull();
  });

  it("should be the innermost that holds all of it where it stands in several", () => {
    expect(findEntered(document, [toTextDrawUnit("c"), toTextDrawUnit("e")])).toBe("Card");
    expect(findEntered(document, [toTextDrawUnit("c"), toTextDrawUnit("b")])).toBe("Card");
    expect(findEntered(document, [toTextDrawUnit("c"), toTextDrawUnit("a")])).toBeNull();
  });

  it("should be none where nothing is selected", () => {
    expect(findEntered(document, [])).toBeNull();
    expect(findEntered(nest("a"), [toTextDrawUnit("a")])).toBeNull();
  });

  it("should take what is new as deep as groups can stand, and leave the rest to the nearest around it", () => {
    const deep = Array.from({ length: MAX_GROUP_DEPTH }, (_, depth) => `g${MAX_GROUP_DEPTH - depth}`).reduce<TNest>((inside, name) => ({ [name]: [inside] }), "a");

    useDocumentStore.getState().open(nest(deep));
    useDocumentStore.getState().select(["a"]);

    expect(readEntered()).toBe(`g${MAX_GROUP_DEPTH}`);
    expect(readEntered(1)).toBe(`g${MAX_GROUP_DEPTH - 1}`);
    expect(readEntered(MAX_GROUP_DEPTH)).toBeNull();
  });
});
