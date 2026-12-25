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
   * Called to try again
   */
  onRetry: () => void;
}
