/**
 * @description
 * A call the renderer made on a context
 */
export interface ICall {

  /**
   * @description
   * The name of the function that was called
   */
  readonly name: string;

  /**
   * @description
   * What it was called with
   */
  readonly args: ReadonlyArray<unknown>;
}

/**
 * @description
 * What can be made to go wrong in a context that stands in for a real one: a shader that does not compile,
 * a program that does not link, no shader at all, a framebuffer that cannot be drawn to,
 * and a context that says nothing of what went wrong
 */
export type TFailure = "vertex" | "fragment" | "link" | "shader" | "framebuffer" | "mute";

/**
 * @description
 * A context that stands in for a real one where no graphics card is at hand, with what the tests read of it and set on it.
 * It draws nothing. It keeps count of what is made on it and deleted from it, answers what it is asked
 * the way a context does, and remembers every call.
 */
export interface IContextDouble {

  /**
   * @description
   * The context to hand to the renderer
   */
  readonly gl: WebGL2RenderingContext;

  /**
   * @description
   * Every call that was made on it, in order
   */
  readonly calls: Array<ICall>;

  /**
   * @description
   * What was made on it and not deleted since: shaders, programs, buffers, textures, framebuffers, renderbuffers and vertex arrays
   */
  readonly live: Set<object>;

  /**
   * @description
   * What goes wrong on it. Nothing does unless a test says so.
   */
  readonly failures: Set<TFailure>;

  /**
   * @description
   * What a test has done right before the context answers a call, to make something go wrong at a chosen moment.
   * Nothing if not set.
   */
  onCall: (call: ICall) => void;

  /**
   * @description
   * Whether it is lost
   */
  isLost: boolean;

  /**
   * @description
   * The longest side of a texture it holds
   */
  textureSize: number;

  /**
   * @description
   * The widest and the tallest viewport it draws through
   */
  viewport: readonly [number, number];

  /**
   * @description
   * The size of its drawing buffer, in device pixels
   */
  buffer: readonly [number, number];
}

/**
 * @description
 * The names of the calls that make something on a context
 */
const MAKERS = new Set(["createShader", "createProgram", "createBuffer", "createTexture", "createFramebuffer", "createRenderbuffer", "createVertexArray"]);

/**
 * @description
 * The names of the calls that delete something from a context
 */
const DELETERS = new Set(["deleteShader", "deleteProgram", "deleteBuffer", "deleteTexture", "deleteFramebuffer", "deleteRenderbuffer", "deleteVertexArray"]);

/**
 * @description
 * Make a context that stands in for a real one. Every constant of a context is a number of its own on it,
 * and every function can be called.
 *
 * @returns The context, with what the tests read of it and set on it
 */
export function createContextDouble(): IContextDouble {
  const constants = new Map<string, number>();
  const kinds = new WeakMap<object, unknown>();
  const double: IContextDouble = {
    gl: new Proxy<WebGL2RenderingContext>(Object.create(null), { get: (_, name) => read(String(name)) }),
    calls: [],
    live: new Set(),
    failures: new Set(),
    onCall: () => {},
    isLost: false,
    textureSize: 8192,
    viewport: [8192, 8192],
    buffer: [300, 150],
  };

  /**
   * @description
   * Give the number of a constant of the context, the same each time
   *
   * @param name - The name of the constant
   * @returns Its number
   */
  function toConstant(name: string): number {
    const value = constants.get(name) ?? 0x1000 + constants.size * 0x40;

    constants.set(name, value);

    return value;
  }

  /**
   * @description
   * Fill the pixels a context is asked to read back, each with where it was read from:
   * its column as its red, its row as its green
   *
   * @param args - What readPixels is called with
   */
  function fillPixels(args: ReadonlyArray<unknown>): void {
    const [left, top, width, , , , pixels] = args;

    if (pixels instanceof Uint8Array && typeof left === "number" && typeof top === "number" && typeof width === "number") {
      pixels.forEach((_, offset) => pixels.set([[left + Math.floor(offset / 4) % width, top + Math.floor(offset / 4 / width), 0, 255][offset % 4] ?? 0], offset));
    }
  }

  /**
   * @description
   * What a context answers to each call that asks it something, by the name of the call
   */
  const answers: Record<string, (args: ReadonlyArray<unknown>) => unknown> = {
    isContextLost: () => double.isLost,
    getShaderParameter: ([shader]) => !double.isLost && !double.failures.has(typeof shader === "object" && shader !== null && kinds.get(shader) === toConstant("VERTEX_SHADER") ? "vertex" : "fragment"),
    getProgramParameter: () => !double.isLost && !double.failures.has("link"),
    getShaderInfoLog: () => double.failures.has("mute") ? null : "ERROR: 0:1: the shader is wrong",
    getProgramInfoLog: () => double.failures.has("mute") ? null : "the program is wrong",
    getUniformLocation: ([, name]) => ({ uniform: name }),
    checkFramebufferStatus: () => double.isLost ? 0 : toConstant(double.failures.has("framebuffer") ? "FRAMEBUFFER_UNSUPPORTED" : "FRAMEBUFFER_COMPLETE"),
    getParameter: ([name]) => double.isLost ? null : name === toConstant("MAX_TEXTURE_SIZE") ? double.textureSize : Int32Array.from(double.viewport),
    readPixels: fillPixels,
  };

  /**
   * @description
   * Answer a call the way a context does
   *
   * @param name - The name of the function that is called
   * @param args - What it is called with
   * @returns What the context answers, which is nothing for most calls
   */
  function answer(name: string, args: ReadonlyArray<unknown>): unknown {
    const [first] = args;

    if (MAKERS.has(name)) {
      const made = { made: name };

      if (name === "createShader" && double.failures.has("shader")) {
        return null;
      }

      kinds.set(made, first);
      double.live.add(made);

      return made;
    }

    if (DELETERS.has(name) && typeof first === "object" && first !== null) {
      double.live.delete(first);
    }

    return answers[name]?.(args);
  }

  /**
   * @description
   * Give what a context has under a name: a number for a constant, the size of its drawing buffer, or a function
   *
   * @param name - The name
   * @returns What the context has under it
   */
  function read(name: string): unknown {
    if (name === "drawingBufferWidth" || name === "drawingBufferHeight") {
      return double.buffer[name === "drawingBufferWidth" ? 0 : 1];
    }

    if (/^[A-Z][A-Z0-9_]*$/.test(name)) {
      return toConstant(name);
    }

    return (...args: Array<unknown>): unknown => {
      double.calls.push({ name, args });
      double.onCall({ name, args });

      return answer(name, args);
    };
  }

  return double;
}

/**
 * @description
 * Pick the calls of one function out of those that were made on a context
 *
 * @param double - The context
 * @param name - The name of the function
 * @returns What it was called with, each time
 */
export function callsOf(double: IContextDouble, name: string): Array<ReadonlyArray<unknown>> {
  return double.calls.filter(call => call.name === name).map(call => call.args);
}
