import type { IGameService } from "../types/game.type.ts";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { useGameStore } from "../../state/game.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { THUMBNAIL_LIMIT, THUMBNAIL_SIZE } from "../consts/sprite.const.ts";
import { readLibrary, readThumbnail } from "./libraries.helper.ts";



vi.mock("./client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));

const LISTING = { textures: [{ name: "chit", width: 32, height: 32, hasAlpha: true }], problems: [] };
const THUMBNAIL = { width: 2, height: 2, pixels: new Uint8ClampedArray(16) };

let library: ReturnType<typeof vi.fn<IGameService["library"]>>;
let thumbnail: ReturnType<typeof vi.fn<IGameService["thumbnail"]>>;

describe("what the page holds of the sprite libraries", () => {
  beforeEach(() => {
    library = vi.fn<IGameService["library"]>(async () => LISTING);
    thumbnail = vi.fn<IGameService["thumbnail"]>(async () => THUMBNAIL);
    TEST_SERVICE.current = { library, thumbnail } as unknown as IGameService;
    useGameStore.getState().take({ ...TEST_REPORT });
  });

  describe("a library", () => {
    it("should be asked of the game, and hold what the game says", async () => {
      expect(await readLibrary("LD_BEAT")).toBe(LISTING);
      expect(library).toHaveBeenCalledWith("LD_BEAT");
    });

    it("should be asked for once, however many ask, and once for each library", async () => {
      await Promise.all([readLibrary("LD_BEAT"), readLibrary("LD_BEAT")]);
      await readLibrary("LD_BEAT");
      await readLibrary("hud");

      expect(library).toHaveBeenCalledTimes(2);
    });

    it("should be asked for again once the game is another, or was read again", async () => {
      await readLibrary("LD_BEAT");
      useGameStore.getState().take({ ...TEST_REPORT, readAt: TEST_REPORT.readAt + 1 });
      await readLibrary("LD_BEAT");

      expect(library).toHaveBeenCalledTimes(2);
    });

    it("should hold nothing when it could not be asked for, and be asked for again the next time", async () => {
      library.mockRejectedValueOnce(new Error("The worker is gone"));

      expect(await readLibrary("LD_BEAT")).toEqual({ textures: [], problems: [] });
      expect(await readLibrary("LD_BEAT")).toBe(LISTING);
    });
  });

  describe("the small picture of a texture", () => {
    it("should be asked of the game at the size the picker shows it", async () => {
      expect(await readThumbnail("LD_BEAT", "chit")).toBe(THUMBNAIL);
      expect(thumbnail).toHaveBeenCalledWith("LD_BEAT", "chit", THUMBNAIL_SIZE);
    });

    it("should be made once for a texture", async () => {
      await Promise.all([readThumbnail("LD_BEAT", "chit"), readThumbnail("LD_BEAT", "chit")]);
      await readThumbnail("LD_BEAT", "chit");
      await readThumbnail("LD_BEAT", "cring");

      expect(thumbnail).toHaveBeenCalledTimes(2);
    });

    it("should be none when it could not be asked for, and be asked for again the next time", async () => {
      thumbnail.mockRejectedValueOnce(new Error("The worker is gone"));

      expect(await readThumbnail("LD_BEAT", "chit")).toBeNull();
      expect(await readThumbnail("LD_BEAT", "chit")).toBe(THUMBNAIL);
    });

    it("should give way once the page holds too many, the one asked for longest ago first", async () => {
      await readThumbnail("LD_BEAT", "first");

      for (let index = 0; index < THUMBNAIL_LIMIT; index++) {
        void readThumbnail("LD_BEAT", `texture${index}`);
      }

      thumbnail.mockClear();
      await readThumbnail("LD_BEAT", `texture${THUMBNAIL_LIMIT - 1}`);

      expect(thumbnail).not.toHaveBeenCalled();

      await readThumbnail("LD_BEAT", "first");

      expect(thumbnail).toHaveBeenCalledOnce();
    });
  });
});
