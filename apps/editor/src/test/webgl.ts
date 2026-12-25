/**
 * @description
 * A call made on a WebGL2 context that stands in for a real one
 */
export interface IGlCall {

  /**
   * @description
   * The function that was called, such as "drawArrays"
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
 * A WebGL2 context that stands in for a real one, which the test environment does not have.
 * It draws nothing. It answers what the renderer asks of a context the way a working one does,
 * remembers every call, and can be made to be lost.
 */
export interface IFakeGl {

  /**
   * @description
   * The context to hand to what draws
   */
  gl: WebGL2RenderingContext;

  /**
   * @description
   * Every call made on the context so far, in order
   */
  readonly calls: Array<IGlCall>;

  /**
   * @description
   * Whether the context is lost
   */
  lost: boolean;

  /**
   * @description
   * The longest side of a texture, and of a screen, the context holds
   */
  size: number;
}

/**
 * @description
 * What a context answers a question it is asked with a number for, by the name of the function
 */
const NUMBERS: Readonly<Record<string, number>> = { getError: 0, getAttribLocation: 0 };

/**
 * @description
 * Create a WebGL2 context that stands in for a real one.
 * Each of its constants is a number of its own, and NO_ERROR is 0, as on a real context.
 * Whatever is created on it is an object of its own, every shader compiles and every program links,
 * and a framebuffer is always complete.
 *
 * @returns The context, the calls made on it, and what a test sets on it
 */
export function createFakeGl(): IFakeGl {
  const constants = new Map<string, number>([["NO_ERROR", 0]]);
  const fake: IFakeGl = { gl: null as unknown as WebGL2RenderingContext, calls: [], lost: false, size: 4096 };

  /**
   * @description
   * Give the number of a constant of the context, which is the same each time it is asked for
   *
   * @param name - The name of the constant
   * @returns Its number
   */
  const constant = (name: string): number => {
    const known = constants.get(name) ?? constants.size + 1000;

    constants.set(name, known);

    return known;
  };

  /**
   * @description
   * Answer a call the way a working context does
   *
   * @param name - The function that was called
   * @param args - What it was called with
   * @returns What the context answers
   */
  const answer = (name: string, args: ReadonlyArray<unknown>): unknown => {
    if (name === "isContextLost") {
      return fake.lost;
    }

    if (name === "getParameter") {
      return args[0] === constant("MAX_VIEWPORT_DIMS") ? new Int32Array([fake.size, fake.size]) : fake.size;
    }

    if (name === "checkFramebufferStatus") {
      return constant("FRAMEBUFFER_COMPLETE");
    }

    if (name === "getShaderParameter" || name === "getProgramParameter") {
      return true;
    }

    if (name.startsWith("create") || name === "getUniformLocation") {
      return {};
    }

    if (name.endsWith("InfoLog")) {
      return "";
    }

    return NUMBERS[name];
  };

  fake.gl = new Proxy({}, {
    get: (_, property) => {
      const name = String(property);

      if (name === "drawingBufferWidth" || name === "drawingBufferHeight") {
        return 1000;
      }

      if (/^[A-Z][A-Z0-9_]*$/.test(name)) {
        return constant(name);
      }

      return (...args: Array<unknown>): unknown => {
        fake.calls.push({ name, args });

        return answer(name, args);
      };
    },
  }) as WebGL2RenderingContext;

  return fake;
}
