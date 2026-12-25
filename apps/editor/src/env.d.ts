/**
 * @description
 * The editor's version, as the workspace's manifest has it, set when the app is built
 */
declare const __APP_VERSION__: string;

/**
 * @description
 * What the page holds beside what every page does
 */
interface Window {

  /**
   * @description
   * The stores of the editor, in the build made for the end-to-end tests and in no other
   */
  __SATD__?: import("./core/types/e2e.type.ts").IE2eHook;
}
