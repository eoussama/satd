import { describe, expect, it, vi } from "vitest";

import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import * as libraries from "../game/libraries.helper.ts";
import * as names from "../model/name.helper.ts";
import { readKnowledge, requestSprites } from "./knowledge.helper.ts";



describe("what the text can name that is not in it", () => {
  it("should be the textures every player has, and the models people have names for", () => {
    const { models, sprites } = readKnowledge();

    expect(sprites).toContain("LD_BEAT:chit");
    expect(models).toContainEqual(expect.objectContaining({ id: 411, name: "Infernus" }));
  });

  it("should say of a prefab that it is one, whose text can have settings", () => {
    expect(readKnowledge().isPrefab).toBe(false);

    useProjectStore.setState({ prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } });
    expect(readKnowledge().isPrefab).toBe(true);
  });

  it("should be the textures of the user's own game too, once they were read", async () => {
    const read = vi.spyOn(libraries, "readLibrary").mockImplementation(async library => ({ textures: [{ name: "chit" }, { name: `${library}_own` }], problems: [] }) as never);

    vi.spyOn(names, "requestModelNames").mockImplementation(() => {});
    useGameStore.setState({ game: { readAt: 5, libraries: [{ name: "ld_beat" }, { name: "mine" }] } as never });
    await requestSprites();
    await requestSprites();

    const { sprites } = readKnowledge();

    expect(read).toHaveBeenCalledTimes(2);
    expect(sprites.slice(0, 4)).toEqual(["ld_beat:chit", "ld_beat:ld_beat_own", "mine:chit", "mine:mine_own"]);
    expect(sprites).not.toContain("LD_BEAT:chit");
    vi.restoreAllMocks();
  });
});
