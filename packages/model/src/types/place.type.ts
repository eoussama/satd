import type { TNullable } from "@eoussama/core";

import type { TScope } from "../enums/index.ts";
import type { IMemberKey } from "./member.type.ts";



/**
 * @description
 * A place in the drawing order of a scope: in which group, and right above what
 */
export interface IMemberPlace {

  /**
   * @description
   * The scope the place is in
   */
  readonly scope: TScope;

  /**
   * @description
   * The id of the group the place is right in, or null for one outside every group
   */
  readonly group: TNullable<string>;

  /**
   * @description
   * What the place is right above, which stands in the same group and scope, or null for the place below all that does
   */
  readonly above: TNullable<IMemberKey>;
}
