import type * as z from "zod/v4";

import type { IAnswer } from "./answer.type.ts";
import type { IGameSource } from "./game.type.ts";



/**
 * @description
 * Something an AI can have done
 */
export interface ITool<TInput extends z.ZodObject = z.ZodObject> {

  /**
   * @description
   * What it is called by
   */
  readonly name: string;

  /**
   * @description
   * What a person sees of it
   */
  readonly title: string;

  /**
   * @description
   * What it does and when it is the one to use, for the AI
   */
  readonly description: string;

  /**
   * @description
   * What it takes
   */
  readonly input: TInput;

  /**
   * @description
   * Whether it changes nothing anywhere, which AI apps ask the person less about
   */
  readonly isReading: boolean;

  /**
   * @description
   * Whether it can write over a file that is there, which AI apps ask the person about first. It does not unless given.
   */
  readonly isReplacing?: boolean;

  /**
   * @description
   * Do it
   *
   * @param given - What the AI gives it
   * @param game - What the server draws with
   * @returns A promise that settles with the answer, or rejects with what is wrong in words an AI can act on
   */
  readonly run: (given: z.infer<TInput>, game: IGameSource) => Promise<IAnswer>;
}
