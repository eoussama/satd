import type { IMenuPanelProps } from "./menu-panel.props.type.ts";



/**
 * @description
 * Props of the MenuPlace component
 */
export interface IMenuPlaceProps extends IMenuPanelProps {

  /**
   * @description
   * Called with what is typed while what the menu holds is on its way
   *
   * @param typed - All of what is typed
   */
  onType: (typed: string) => void;
}
