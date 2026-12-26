import type { PartError } from "../../errors/part.error.ts";



/**
 * @description
 * Props of the LoadFailure component
 */
export interface ILoadFailureProps {

  /**
   * @description
   * What could not be loaded, as a sentence starts with it, such as "The text"
   */
  what: string;

  /**
   * @description
   * Why it could not be loaded
   */
  error: PartError;

  /**
   * @description
   * Called to try again
   */
  onRetry: () => void;
}
