import type { TNullable } from "@eoussama/core";



/**
 * @description
 * One call made on a canvas context, with the state the context was in when it was made
 */
export interface IContextCall {

  /**
   * @description
   * The method called, such as "fillRect"
   */
  readonly method: string;

  /**
   * @description
   * What it was called with
   */
  readonly args: ReadonlyArray<unknown>;

  /**
   * @description
   * The properties the context had been given by then, such as fillStyle, font and globalAlpha
   */
  readonly state: Readonly<Record<string, unknown>>;
}

/**
 * @description
 * A canvas context that draws nothing and remembers everything it was asked to draw
 */
export interface IRecordingContext {

  /**
   * @description
   * The context to hand to what draws
   */
  readonly context: CanvasRenderingContext2D;

  /**
   * @description
   * Every call made on the context so far, in order
   */
  readonly calls: Array<IContextCall>;
}

/**
 * @description
 * Create a canvas context that draws nothing and remembers every call made on it, for a test to read.
 * The test environment has no canvas to draw on, and what matters to a test is what was asked for.
 * save and restore keep and bring back the properties, as a real context does.
 * A text is measured as six tenths of the size of the font for each of its letters, which is about what the interface font takes.
 * What is read back of it is empty.
 *
 * @returns The context and the list its calls are added to
 */
export function createRecordingContext(): IRecordingContext {
  const calls: Array<IContextCall> = [];
  const saved: Array<Record<string, unknown>> = [];
  let state: Record<string, unknown> = {};

  const context = new Proxy({}, {
    get: (_, property) => {
      const method = String(property);

      return (...args: Array<unknown>): unknown => {
        calls.push({ method, args, state: { ...state } });

        if (method === "save") {
          saved.push({ ...state });
        }

        if (method === "restore") {
          state = saved.pop() ?? {};
        }

        if (method === "measureText") {
          const size = Number(/([\d.]+)px/.exec(String(state.font))?.[1] ?? 10);
          const width = String(args[0]).length * 0.6 * size;

          return { width, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width, actualBoundingBoxAscent: 0.7 * size, actualBoundingBoxDescent: 0 };
        }

        if (method === "getImageData") {
          return { width: args[2], height: args[3], data: new Uint8ClampedArray(Number(args[2]) * Number(args[3]) * 4) };
        }

        return undefined;
      };
    },
    set: (_, property, value) => {
      state[String(property)] = value;

      return true;
    },
  });

  return { context: context as CanvasRenderingContext2D, calls };
}

/**
 * @description
 * The recording context of each canvas that was asked for one
 */
const recordings = new WeakMap<HTMLCanvasElement, IRecordingContext>();

/**
 * @description
 * Find the recording context of a canvas, which is created the first time the canvas is asked for it
 *
 * @param canvas - The canvas
 * @returns The context of the canvas and the calls made on it
 */
export function getRecording(canvas: HTMLCanvasElement): IRecordingContext {
  const recording = recordings.get(canvas) ?? createRecordingContext();

  recordings.set(canvas, recording);

  return recording;
}

/**
 * @description
 * The WebGL2 context every canvas gives, or null while a canvas gives none, as in a browser without WebGL2
 */
let webgl: TNullable<WebGL2RenderingContext> = null;

/**
 * @description
 * Have every canvas give a WebGL2 context from now on, or none
 *
 * @param context - The context to give, which stands in for a real one, or null for a browser without WebGL2
 */
export function giveWebgl(context: TNullable<WebGL2RenderingContext>): void {
  webgl = context;
}

/**
 * @description
 * Give every canvas a recording context for its 2D context, in place of the nothing the test environment gives it.
 * A canvas gives no WebGL2 context unless a test has it give one.
 */
export function installRecordingContexts(): void {
  const getContext = function (this: HTMLCanvasElement, type: string): unknown {
    return type === "2d" ? getRecording(this).context : type === "webgl2" ? webgl : null;
  };

  HTMLCanvasElement.prototype.getContext = getContext as unknown as typeof HTMLCanvasElement.prototype.getContext;
}
