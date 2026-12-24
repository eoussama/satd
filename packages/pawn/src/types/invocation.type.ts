import type { IPawnRange } from "./issue.type.ts";
import type { IPawnNative } from "./native.type.ts";
import type { IPawnToken } from "./token.type.ts";



/**
 * @description
 * A call to one of the TextDraw functions as it stands in the code, before any of its values is worked out
 */
export interface IPawnInvocation {

  /**
   * @description
   * The name the function is called by, which may be a wrapper's: a known name with something in front that
   * ends in an underscore, or something behind that starts with Ex or with an underscore
   */
  readonly name: string;

  /**
   * @description
   * The function that is called
   */
  readonly native: IPawnNative;

  /**
   * @description
   * Where the call is, from its name to its closing parenthesis
   */
  readonly range: IPawnRange;

  /**
   * @description
   * The pieces of each of its arguments, in order
   */
  readonly arguments: ReadonlyArray<ReadonlyArray<IPawnToken>>;

  /**
   * @description
   * The pieces of what the result of a call that creates is kept in, such as hud[playerid][3].
   * It is empty for any other call, and for a create whose result is not put in a variable.
   */
  readonly target: ReadonlyArray<IPawnToken>;

  /**
   * @description
   * Which function the call is in: the place of the brace that opens it among the pieces of the code,
   * or -1 for a call that is in no function
   */
  readonly block: number;

  /**
   * @description
   * Whether the call runs in a loop, so that it may run several times
   */
  readonly isLooped: boolean;

  /**
   * @description
   * Whether the call runs under a condition, so that it may not run at all
   */
  readonly isConditional: boolean;
}

/**
 * @description
 * The calls to the TextDraw functions found in a piece of code
 */
export interface IPawnInvocations {

  /**
   * @description
   * The calls, in the order they stand in the code
   */
  readonly invocations: ReadonlyArray<IPawnInvocation>;

  /**
   * @description
   * The names of TextDraw functions that open a parenthesis nothing closes, which are not read as calls
   */
  readonly unbalanced: ReadonlyArray<IPawnToken>;
}
