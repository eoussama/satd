/**
 * @description
 * Props of the ScriptField component, and of the ScriptView component, which loads it
 */
export interface IScriptFieldProps {

  /**
   * @description
   * Whether the code shows. Behind another tab it does not, and is not written.
   */
  shown: boolean;

  /**
   * @description
   * Whether the code and the canvas have one selection, as beside the canvas. In a dialog over it they do not.
   */
  selects: boolean;
}
