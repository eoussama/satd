/**
 * @description
 * Props of the PrefabSettingName component
 */
export interface IPrefabSettingNameProps {

  /**
   * @description
   * What the field is called for whoever does not see what it stands in
   */
  title: string;

  /**
   * @description
   * The name it starts with
   */
  name: string;

  /**
   * @description
   * Whether it takes the keys as it shows, for one that takes the place of a name that is typed over. What opens beside a field gives them to it otherwise.
   */
  isAsked?: boolean;

  /**
   * @description
   * Called with what is typed, for whoever has a button that takes it
   *
   * @param text - What the field holds
   */
  onType?: (text: string) => void;

  /**
   * @description
   * Called once with the name that was given: on Enter, and as the field is left where it takes the name with that
   *
   * @param name - The name, or an empty text for the one there was
   * @param isLeft - Whether the field was left for something else
   */
  onName: (name: string, isLeft: boolean) => void;
}
