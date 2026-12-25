import type { ICustomModel } from "@satd/game";
import type { IPreviewCommand } from "@satd/layout";

import type { EGameCall } from "../enums/game-call.enum.ts";
import type { TGameReading } from "../enums/game-reading.enum.ts";
import type { ICustomEntry, ICustomGiven } from "./custom.type.ts";
import type { IGameProgress, IListedFile, ITextureNeeds } from "./game.type.ts";



/**
 * @description
 * What the page sends the worker that reads the user's game: one thing to do, under a number the answer comes back under
 */
export type TGameRequest
  = | { readonly id: number; readonly call: typeof EGameCall.READ; readonly files: ReadonlyArray<IListedFile>; readonly reading: TGameReading }
    | { readonly id: number; readonly call: typeof EGameCall.ATTACH; readonly files: ReadonlyArray<IListedFile> }
    | { readonly id: number; readonly call: typeof EGameCall.RESTORE }
    | { readonly id: number; readonly call: typeof EGameCall.FORGET }
    | { readonly id: number; readonly call: typeof EGameCall.TEXTURES; readonly needs: ITextureNeeds }
    | { readonly id: number; readonly call: typeof EGameCall.PREVIEW; readonly command: IPreviewCommand }
    | { readonly id: number; readonly call: typeof EGameCall.PORTRAIT; readonly command: IPreviewCommand; readonly size: number }
    | { readonly id: number; readonly call: typeof EGameCall.KEEP; readonly models: ReadonlyArray<number>; readonly libraries: ReadonlyArray<string> }
    | { readonly id: number; readonly call: typeof EGameCall.UNUSED; readonly models: ReadonlyArray<number>; readonly libraries: ReadonlyArray<string> }
    | { readonly id: number; readonly call: typeof EGameCall.DROP; readonly paths: ReadonlyArray<string> }
    | { readonly id: number; readonly call: typeof EGameCall.CUSTOMS; readonly entries: ReadonlyArray<ICustomEntry> }
    | { readonly id: number; readonly call: typeof EGameCall.TAKE_CUSTOM; readonly custom: ICustomModel; readonly shape: ICustomGiven; readonly textures: ICustomGiven }
    | { readonly id: number; readonly call: typeof EGameCall.NAMES }
    | { readonly id: number; readonly call: typeof EGameCall.LIBRARY; readonly library: string }
    | { readonly id: number; readonly call: typeof EGameCall.THUMBNAIL; readonly library: string; readonly texture: string; readonly size: number };

/**
 * @description
 * What the worker sends back for a request, under the number of the request: how far it is, any number of times,
 * and then either what it came to or why it failed
 */
export type TGameReply
  = | { readonly id: number; readonly progress: IGameProgress }
    | { readonly id: number; readonly result: unknown }
    | { readonly id: number; readonly failure: string };

/**
 * @description
 * What the page knows the worker by: something to send requests to, and to hear the answers of
 */
export type TGameWorker = Pick<Worker, "postMessage" | "addEventListener">;
