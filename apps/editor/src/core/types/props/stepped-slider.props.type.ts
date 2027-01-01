import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * Props of the SteppedSlider component
 */
export interface ISteppedSliderProps {

  /**
   * @description
   * What the slider is called
   */
  title: string;

  /**
   * @description
   * What each stop is called, from the first to the last. There are two at least.
   */
  stops: ReadonlyArray<string>;

  /**
   * @description
   * Which stop it is at, from 0 on, or the mark that the things it sets are at several
   */
  value: TShared<number>;

  /**
   * @description
   * Whether it only shows where it is: no key and no press moves it, and Tab goes past it. It can be moved unless it is given.
   */
  disabled?: boolean;

  /**
   * @description
   * Called with the stop a key goes to
   *
   * @param stop - The stop
   */
  onSet: (stop: number) => void;

  /**
   * @description
   * Called when a drag along the slider begins: a change made little by little, that one undo is to take back
   */
  onDragStart: () => void;

  /**
   * @description
   * Called with the stop a drag is at, each time that is another one
   *
   * @param stop - The stop
   */
  onDrag: (stop: number) => void;

  /**
   * @description
   * Called when a drag ends
   *
   * @param keep - Whether what it changed stays, which it does not when the drag was given up
   */
  onDragEnd: (keep: boolean) => void;
}
