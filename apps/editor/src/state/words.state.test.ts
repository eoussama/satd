import type { IWordColors } from "../core/types/words.type.ts";

import { describe, expect, it, vi } from "vitest";

import { EWordColor } from "../core/enums/word-color.enum.ts";
import { useWordsStore } from "./words.state.ts";



/**
 * @description
 * What the row of dots shows of words that have the color of their text
 */
const COLORS: IWordColors = { own: 0xFFFFFFFF, on: EWordColor.OWN, shade: null, hasLighter: false, hasOwn: true, note: null, isBlocked: false };

describe("the words that are selected", () => {
  it("should be told of only as what the row shows changes", () => {
    const heard = vi.fn();
    const stop = useWordsStore.subscribe(heard);
    const { show } = useWordsStore.getState();

    show(COLORS);
    show({ ...COLORS });
    expect(heard).toHaveBeenCalledTimes(1);

    show({ ...COLORS, note: "Something" });
    show(null);
    show(null);
    expect(heard).toHaveBeenCalledTimes(3);
    expect(useWordsStore.getState().colors).toBeNull();
    stop();
  });

  it("should have one way to the row, which only who offered it takes back", () => {
    const { offer, retract } = useWordsStore.getState();
    const [first, second] = [vi.fn(), vi.fn()];

    offer(first);
    offer(second);
    retract(first);
    expect(useWordsStore.getState().goTo).toBe(second);

    retract(second);
    expect(useWordsStore.getState().goTo).toBeNull();
  });
});
