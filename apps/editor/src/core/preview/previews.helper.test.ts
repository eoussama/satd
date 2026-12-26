import type { IPreviewCommand } from "@satd/layout";
import type { IPreview, ITextDraw } from "@satd/model";
import type { IPicture } from "@satd/raster";

import type { IGameService } from "../types/game.type.ts";
import type { IPreviewAnswer } from "../types/preview.type.ts";

import { createDocument, createTextDraw, EFont } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { usePreviewStore } from "../../state/preview.state.ts";
import { createPreviewCommand } from "../../test/preview.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { leaveFor } from "../../test/tabs.ts";
import { EPreviewLack } from "../enums/preview-lack.enum.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { moveTextDraw } from "../textdraw/textdraw.helper.ts";
import { keepSoon } from "./keep.helper.ts";
import { PREVIEWS, readPreviews, resetPreviews, retryPreviews, watchPreviews } from "./previews.helper.ts";



vi.mock("../game/client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));
vi.mock("./keep.helper.ts", () => ({ keepSoon: vi.fn() }));

/**
 * @description
 * A preview the worker was asked for, and the way to answer it
 */
interface IAsked {

  /**
   * @description
   * What was asked for
   */
  readonly command: IPreviewCommand;

  /**
   * @description
   * Answers it, with a picture of its own unless another answer is given
   */
  readonly answer: (answer?: IPreviewAnswer) => Promise<void>;
}

const asked: Array<IAsked> = [];

let stop: () => void = () => {};

/**
 * @description
 * Make a model preview for a document
 *
 * @param id - Its id, which is its name too
 * @param preview - What it shows
 * @returns The TextDraw
 */
function create(id: string, preview: Partial<IPreview> = {}): ITextDraw {
  return createTextDraw({ id, name: id, font: EFont.PREVIEW, position: { x: 10, y: 10 }, textSize: { x: 64, y: 64 }, preview: { model: 411, ...preview } });
}

/**
 * @description
 * Put TextDraws in the document in place of the ones it has
 *
 * @param textdraws - The TextDraws
 */
function put(...textdraws: ReadonlyArray<ITextDraw>): void {
  useDocumentStore.getState().change("Change", document => ({ ...document, textdraws }));
}

/**
 * @description
 * Turn a model preview of the document about z
 *
 * @param z - The angle
 * @param ids - The ids of the previews to turn
 */
function turn(z: number, ...ids: ReadonlyArray<string>): void {
  useDocumentStore.getState().change("Turn", document => ({
    ...document,
    textdraws: document.textdraws.map(textdraw => ids.includes(textdraw.id) ? { ...textdraw, preview: { ...textdraw.preview, rotation: { x: 0, y: 0, z } } } : textdraw),
  }));
}

/**
 * @description
 * Tell what the worker was asked for so far
 *
 * @returns The id of each TextDraw, its model and its angle about z
 */
function list(): Array<string> {
  return asked.map(({ command }) => `${command.textdrawId} ${command.preview.model} ${command.preview.rotation.z}`);
}

describe("the pictures of the model previews", () => {
  beforeEach(() => {
    asked.length = 0;
    vi.mocked(keepSoon).mockClear();
    resetPreviews();
    TEST_SERVICE.current = {
      preview: async (command: IPreviewCommand) => new Promise<IPreviewAnswer>((resolve) => {
        asked.push({
          command,
          answer: async (answer = { picture: { width: 1, height: 1, pixels: new Uint8Array(4) }, lack: null, reasons: [] }) => {
            resolve(answer);
            await new Promise(settled => setTimeout(settled, 0));
          },
        });
      }),
    } as unknown as IGameService;
    useGameStore.getState().take(TEST_REPORT);
    stop = watchPreviews();
  });

  afterEach(async () => {
    // Nothing is left on its way for the test that comes next.
    useDocumentStore.setState(useDocumentStore.getInitialState(), true);
    await Promise.all(asked.map(async ({ answer }) => answer()));
    stop();
    resetPreviews();
    usePreviewStore.setState(usePreviewStore.getInitialState(), true);
  });

  it("should be rendered one at a time, and tell what paints with textures as each arrives", async () => {
    const { revision } = useGameStore.getState();

    put(create("a"), create("b", { model: 400 }));
    expect(list()).toEqual(["a 411 0"]);

    await asked[0]!.answer();
    expect(PREVIEWS.has("a")).toBe(true);
    expect(useGameStore.getState().revision).toBe(revision + 1);
    expect(list()).toEqual(["a 411 0", "b 400 0"]);

    await asked[1]!.answer();
    expect(PREVIEWS.has("b")).toBe(true);
    expect(list()).toHaveLength(2);
  });

  it("should start with what is selected", async () => {
    put(create("a"), create("b", { model: 400 }), create("c", { model: 522 }));
    useDocumentStore.getState().select(["c"]);
    await asked[0]!.answer();

    expect(list()).toEqual(["a 411 0", "c 522 0"]);
  });

  it("should never put a step of a scrub in line: what is asked next is what is wanted by then, and the step before shows meanwhile", async () => {
    put(create("a"));
    turn(1, "a");
    turn(2, "a");
    turn(3, "a");
    expect(list()).toEqual(["a 411 0"]);

    await asked[0]!.answer();
    expect(PREVIEWS.has("a")).toBe(true);
    expect(list()).toEqual(["a 411 0", "a 411 3"]);

    await asked[1]!.answer();
    expect(list()).toHaveLength(2);
  });

  it("should have several that are turned together take turns", async () => {
    put(create("a"), create("b", { model: 400 }));
    useDocumentStore.getState().select(["a", "b"]);
    await asked[0]!.answer();
    await asked[1]!.answer();

    turn(1, "a", "b");
    turn(2, "a", "b");
    await asked[2]!.answer();
    turn(3, "a", "b");
    await asked[3]!.answer();

    expect(list().slice(2)).toEqual(["a 411 1", "b 400 2", "a 411 3"]);
  });

  it("should drop the picture of a model that is no longer the one", async () => {
    put(create("a"));
    put(create("a", { model: 400 }));
    await asked[0]!.answer();

    expect(PREVIEWS.has("a")).toBe(false);
    expect(list()).toEqual(["a 411 0", "a 400 0"]);
  });

  it("should have what was read for one kept once it shows, and nothing of one that was dropped", async () => {
    put(create("a"));
    put(create("a", { model: 400 }));
    await asked[0]!.answer();
    expect(keepSoon).not.toHaveBeenCalled();

    await asked[1]!.answer();
    expect(keepSoon).toHaveBeenCalledOnce();
  });

  it("should drop the picture of a TextDraw that is gone, and let go of the ones that were there", async () => {
    put(create("a"), create("b", { model: 400 }));
    await asked[0]!.answer();
    put();
    await asked[1]!.answer();

    expect(PREVIEWS.size).toBe(0);
    expect(usePreviewStore.getState().notes.size).toBe(0);
  });

  it("should give a copy the picture of what it is a copy of, with nothing rendered", async () => {
    put(create("a"));
    await asked[0]!.answer();
    put(create("a"), create("b"));
    await Promise.resolve();

    expect(PREVIEWS.get("b")).toBe(PREVIEWS.get("a"));
    expect(list()).toHaveLength(1);
  });

  it("should say what a preview came to when it has no picture, and not ask for it again until something changes", async () => {
    put(create("a"));
    await asked[0]!.answer({ picture: null, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] });
    useDocumentStore.getState().select(["a"]);

    expect(usePreviewStore.getState().notes.get("a")).toEqual({ model: 411, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] });
    expect(PREVIEWS.has("a")).toBe(false);
    expect(list()).toHaveLength(1);

    retryPreviews();
    useGameStore.getState().take({ ...TEST_REPORT });
    expect(list()).toHaveLength(2);
  });

  it("should not render again what was as it should be when more of the game is at hand, but for the models that are named", async () => {
    put(create("a"), create("b", { model: 400 }));
    await asked[0]!.answer();
    await asked[1]!.answer();
    retryPreviews();
    useGameStore.getState().bump();
    expect(list()).toHaveLength(2);

    retryPreviews([400]);
    useGameStore.getState().bump();
    expect(list()).toEqual(["a 411 0", "b 400 0", "b 400 0"]);
  });

  it("should drop what was asked of the game as it was before", async () => {
    put(create("a"));
    resetPreviews();
    await asked[0]!.answer();

    expect(PREVIEWS.has("a")).toBe(false);
    expect(list()).toHaveLength(2);
  });

  it("should not ask again and again for a preview the worker fails", async () => {
    TEST_SERVICE.current = { preview: vi.fn(async () => Promise.reject(new Error("The worker stopped."))) } as unknown as IGameService;
    put(create("a"));
    await new Promise(settled => setTimeout(settled, 0));

    expect(TEST_SERVICE.current.preview).toHaveBeenCalledOnce();
  });

  it("should render the one that is selected though it is hidden, and no other that is", async () => {
    put(create("a"), create("b", { model: 400 }));
    await asked[0]!.answer();
    await asked[1]!.answer();
    useDocumentStore.getState().setHidden(["a", "b"], true);
    turn(5, "a", "b");
    expect(list()).toHaveLength(2);

    useDocumentStore.getState().select(["b"]);
    expect(list().slice(2)).toEqual(["b 400 5"]);
  });

  it("should be read for what is painted elsewhere: the ones that are held as they are, and any other rendered once and not held", async () => {
    const { signal } = new AbortController();

    put(create("a"));
    await asked[0]!.answer();

    const reading = readPreviews([asked[0]!.command, createPreviewCommand(400, {}, "b"), createPreviewCommand(400, {}, "c")], signal);

    await new Promise(settled => setTimeout(settled, 0));
    expect(list()).toEqual(["a 411 0", "b 400 0"]);

    await asked[1]!.answer({ picture: null, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] });

    const found = await reading;

    expect(found.get("a")).toEqual({ picture: PREVIEWS.get("a"), lack: null, reasons: [] });
    expect(found.get("b")).toEqual({ picture: null, lack: EPreviewLack.AWAY, reasons: ["Out of reach."] });
    expect(found.get("c")).toBe(found.get("b"));
    expect(list()).toHaveLength(2);
    expect(usePreviewStore.getState().notes.has("b")).toBe(false);
  });

  it("should be read no further once nobody waits for them", async () => {
    const controller = new AbortController();
    const reading = readPreviews([createPreviewCommand(400, {}, "b"), createPreviewCommand(401, {}, "c")], controller.signal);

    const refused = expect(reading).rejects.toThrow();

    controller.abort();
    await asked[0]!.answer();

    await refused;
    expect(list()).toEqual(["b 400 0"]);
  });

  it("should render the hidden one again that is selected when it is turned", async () => {
    put(create("a"));
    await asked[0]!.answer();
    useDocumentStore.getState().select(["a"]);
    useDocumentStore.getState().setHidden(["a"], true);
    turn(5, "a");

    expect(list()).toEqual(["a 411 0", "a 411 5"]);
  });

  it("should look at none of them when something else of the document changes, or one is only moved", async () => {
    const spy = vi.spyOn(usePreviewStore.getState(), "forget");
    const text = createTextDraw({ id: "text", name: "text", text: "Text" });

    put(create("a"), text);
    await asked[0]!.answer();
    spy.mockClear();

    // What is no longer needed is let go of each time they are looked at.
    put(...useDocumentStore.getState().history.present.state.textdraws.map(textdraw => moveTextDraw(textdraw, { x: 5, y: 5 })));
    expect(spy).not.toHaveBeenCalled();

    put(create("a"), text);
    expect(spy).toHaveBeenCalledOnce();
    expect(list()).toHaveLength(1);
    spy.mockRestore();
  });

  it("should ask for nothing while nothing is known of the game, and for what is there once something is", async () => {
    useGameStore.getState().take(null);
    put(create("a"));

    expect(asked).toEqual([]);

    useGameStore.getState().take(TEST_REPORT);

    expect(asked).toHaveLength(1);
  });

  describe("of a project that is left for another", () => {
    /**
     * @description
     * Leave a project with a preview that has its picture for another with a preview of the same id
     *
     * @param answer - What the picture of the first comes to, one with nothing wrong unless given
     * @returns A promise that settles with the picture
     */
    async function leave(answer?: IPreviewAnswer): Promise<IPicture | undefined> {
      leaveFor(createDocument({ name: "one", textdraws: [create("a")] }));
      await asked[0]!.answer(answer);

      const picture = PREVIEWS.get("a");

      leaveFor(createDocument({ name: "two", textdraws: [create("a", { model: 400 })] }));

      return picture;
    }

    it("should never show in the other, whatever the TextDraws are called", async () => {
      await leave();

      expect(PREVIEWS.has("a")).toBe(false);
      expect(usePreviewStore.getState().notes.size).toBe(0);
      expect(list()).toEqual(["a 411 0", "a 400 0"]);
    });

    it("should be there at once as the project is gone back to, with nothing asked of the worker", async () => {
      const picture = await leave();

      await asked[1]!.answer();
      void goToTab("one");

      expect(PREVIEWS.get("a")).toBe(picture);
      expect(usePreviewStore.getState().notes.get("a")?.model).toBe(411);
      expect(list()).toHaveLength(2);
    });

    it("should be rendered again when it came to less than it should, or the game's files are others by then", async () => {
      await leave({ picture: null, lack: EPreviewLack.AWAY, reasons: [] });
      await asked[1]!.answer();
      void goToTab("one");

      expect(list().slice(2)).toEqual(["a 411 0"]);

      await asked[2]!.answer();
      void goToTab("two");
      resetPreviews();
      useGameStore.getState().bump();
      await asked[3]!.answer();
      void goToTab("one");

      expect(PREVIEWS.has("a")).toBe(false);
      expect(list().at(-1)).toBe("a 411 0");
    });

    it("should not be taken by the other when it arrives after that was gone to", async () => {
      leaveFor(createDocument({ name: "one", textdraws: [create("a")] }));
      leaveFor(createDocument({ name: "two", textdraws: [create("a", { rotation: { x: 0, y: 0, z: 90 } })] }));
      await asked[0]!.answer();

      expect(PREVIEWS.has("a")).toBe(false);
      expect(list()).toEqual(["a 411 0", "a 411 90"]);
    });
  });
});
