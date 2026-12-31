import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_SCREEN } from "../core/consts/screen.const.ts";
import { selectUnits, toGroupUnit } from "../core/group/unit.helper.ts";
import { updateHere } from "../core/prefab/follow.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useGameStore } from "../state/game.state.ts";
import { useViewStore } from "../state/view.state.ts";
import { nest } from "../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab, revisePrefab } from "../test/prefabs.ts";
import { useMeantCopies } from "./meant-copies.hook.ts";



/**
 * @description
 * A prefab with a text whose lines wrap in a box, around which the game puts as many pixels on every screen
 */
const BUTTON = revisePrefab(makePrefab(), "label", { text: "Buy it now please and more", useBox: true });

describe("useMeantCopies", () => {
  beforeEach(() => {
    const { groups, textdraws, ...document } = editCopies(nest("a"), { ...BUTTON, version: 500, shaped: 500 }, 0);

    // One that is larger, as it was brought to the prefab on the screen it was made on.
    knowPrefabs(BUTTON);
    useViewStore.getState().setScreen(DEFAULT_SCREEN);
    useDocumentStore.getState().open({ ...document, textdraws, groups: groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, scale: { x: 1.3, y: 1.7 } } }) });
    updateHere([BUTTON]);
    knowPrefabs({ ...BUTTON, version: 3000, shaped: 3000 });
    selectUnits([toGroupUnit("Button")]);
  });

  it("should ask again whether a copy is as its prefab on another screen, which it is laid out by", () => {
    const { result } = renderHook(() => useMeantCopies());

    expect(result.current.map(({ isUnlike }) => isUnlike)).toEqual([false]);

    act(() => useViewStore.getState().setScreen({ width: 640, height: 480 }));
    expect(result.current.map(({ isUnlike }) => isUnlike)).toEqual([true]);

    act(() => useViewStore.getState().setScreen(DEFAULT_SCREEN));
    expect(result.current.map(({ isUnlike }) => isUnlike)).toEqual([false]);
  });

  it("should ask again with other game files, whose letters are as wide as they are there", () => {
    const { data } = useGameStore.getState();
    const { result } = renderHook(() => useMeantCopies());
    const before = result.current;

    act(() => useGameStore.setState({ data: { ...data } }));
    expect(result.current).not.toBe(before);
    expect(result.current).toEqual(before);

    act(() => useGameStore.setState({ data }));
  });
});
