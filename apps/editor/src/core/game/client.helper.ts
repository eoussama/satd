import type { TNullable } from "@eoussama/core";
import type { ICustomModel } from "@satd/game";
import type { IPreviewCommand } from "@satd/layout";

import type { TGameReading } from "../enums/game-reading.enum.ts";
import type { ICustomEntry, ICustomGiven, ICustomStatus, ICustomTaking } from "../types/custom.type.ts";
import type { TGameReply, TGameRequest, TGameWorker } from "../types/game-channel.type.ts";
import type { IGameProgress, IGameRead, IGameReport, IGameService, IGameTally, IKeptFile, ILibraryListing, IListedFile, ITextureBundle, ITextureNeeds, IThumbnail } from "../types/game.type.ts";
import type { IModelNames, IPreviewAnswer } from "../types/preview.type.ts";

import { getSpoken, t } from "@satd/language";
import { EGameCall } from "../enums/game-call.enum.ts";



/**
 * @description
 * A request the worker has not answered yet
 */
interface IWaiting {

  /**
   * @description
   * Settles the request with what it came to
   */
  readonly resolve: (result: unknown) => void;

  /**
   * @description
   * Settles the request with why it failed
   */
  readonly reject: (error: Error) => void;

  /**
   * @description
   * Told how far the request is, for a request that says so as it goes
   */
  readonly onProgress: TNullable<(progress: IGameProgress) => void>;
}

/**
 * @description
 * What a request holds beside its number
 */
type TGameAsk = TGameRequest extends infer T ? T extends TGameRequest ? Omit<T, "id"> : never : never;

/**
 * @description
 * What a request fails with when the worker breaks down without a word
 */
const STOPPED = t("game.whatReadsTheGamesFilesStoppedTry");

/**
 * @description
 * The service of the worker the editor reads the game in, once it was asked for
 */
let client: TNullable<IGameService> = null;

/**
 * @description
 * Create the page's side of the channel to the worker that reads the user's game: a service that sends each thing it is
 * asked to the worker, and settles with what the worker answers. Whoever asks need not know there is a worker.
 * A worker that breaks down fails every request that was waiting for it, with what it said.
 *
 * @param worker - The worker
 * @returns The service, as the page asks it
 */
export function createGameClient(worker: TGameWorker): IGameService {
  const waiting = new Map<number, IWaiting>();
  let count = 0;

  /**
   * @description
   * Ask the worker for one thing, and wait for its answer
   *
   * @param ask - What to do
   * @param onProgress - Told how far it is as it goes, by nothing unless given
   * @returns A promise that settles with what it came to, or rejects with why it failed
   */
  const request = async <T>(ask: TGameAsk, onProgress: TNullable<(progress: IGameProgress) => void> = null): Promise<T> => {
    const id = ++count;

    return new Promise<T>((resolve, reject) => {
      waiting.set(id, { resolve: result => resolve(result as T), reject, onProgress });
      worker.postMessage({ ...ask, id });
    });
  };

  worker.addEventListener("message", (event: MessageEvent<TGameReply>) => {
    const reply = event.data;
    const asked = waiting.get(reply.id);

    if (asked === undefined) {
      return;
    }

    if ("progress" in reply) {
      asked.onProgress?.(reply.progress);

      return;
    }

    waiting.delete(reply.id);

    if ("failure" in reply) {
      asked.reject(new Error(reply.failure));
    }
    else {
      asked.resolve(reply.result);
    }
  });

  worker.addEventListener("error", (event: ErrorEvent) => {
    // A worker whose file could not be fetched says nothing of why, not even an empty message.
    const said: unknown = event.message;
    const error = new Error(typeof said === "string" && said !== "" ? said : STOPPED);

    for (const asked of waiting.values()) {
      asked.reject(error);
    }

    waiting.clear();
  });

  return {
    read: async (files: ReadonlyArray<IListedFile>, reading: TGameReading, onProgress: (progress: IGameProgress) => void) => request<IGameRead>({ call: EGameCall.READ, files, reading }, onProgress),
    attach: async (files: ReadonlyArray<IListedFile>) => request<TNullable<IGameReport>>({ call: EGameCall.ATTACH, files }),
    restore: async () => request<TNullable<IGameReport>>({ call: EGameCall.RESTORE }),
    forget: async () => request<void>({ call: EGameCall.FORGET }),
    textures: async (needs: ITextureNeeds) => request<ITextureBundle>({ call: EGameCall.TEXTURES, needs }),
    preview: async (command: IPreviewCommand) => request<IPreviewAnswer>({ call: EGameCall.PREVIEW, command }),
    portrait: async (command: IPreviewCommand, size: number) => request<TNullable<IThumbnail>>({ call: EGameCall.PORTRAIT, command, size }),
    keep: async (models: ReadonlyArray<number>, libraries: ReadonlyArray<string>) => request<TNullable<string>>({ call: EGameCall.KEEP, models, libraries }),
    unused: async (models: ReadonlyArray<number>, libraries: ReadonlyArray<string>) => request<TNullable<ReadonlyArray<IKeptFile>>>({ call: EGameCall.UNUSED, models, libraries }),
    drop: async (paths: ReadonlyArray<string>) => request<IGameTally>({ call: EGameCall.DROP, paths }),
    customs: async (entries: ReadonlyArray<ICustomEntry>) => request<ReadonlyArray<ICustomStatus>>({ call: EGameCall.CUSTOMS, entries }),
    takeCustom: async (custom: ICustomModel, shape: ICustomGiven, textures: ICustomGiven) => request<ICustomTaking>({ call: EGameCall.TAKE_CUSTOM, custom, shape, textures }),
    names: async () => request<IModelNames>({ call: EGameCall.NAMES }),
    library: async (library: string) => request<ILibraryListing>({ call: EGameCall.LIBRARY, library }),
    thumbnail: async (library: string, texture: string, size: number) => request<TNullable<IThumbnail>>({ call: EGameCall.THUMBNAIL, library, texture, size }),
  };
}

/**
 * @description
 * Get the service that reads the user's game, which runs in a worker so that nothing it reads or decodes holds the page up.
 * The worker is started the first time the service is asked for, and is the only one for as long as the page lives.
 * One that broke down before it ever answered did not start, as when its file could not be fetched: it would never answer,
 * and gives way to another the next time the service is asked for.
 *
 * @returns The service
 */
export function getGameClient(): IGameService {
  if (client === null) {
    const worker = new Worker(new URL("./game.worker.ts", import.meta.url), { type: "module" });
    let started = false;

    // What it says of the files is said in the language of the page.
    worker.postMessage(getSpoken());
    client = createGameClient(worker);

    worker.addEventListener("message", () => {
      started = true;
    }, { once: true });

    worker.addEventListener("error", () => {
      if (!started) {
        client = null;
      }
    });
  }

  return client;
}
