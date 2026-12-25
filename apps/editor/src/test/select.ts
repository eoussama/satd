import { fireEvent, screen } from "@testing-library/react";



/**
 * @description
 * Pick a value of a select: open it, and press the value with a whole press of the mouse.
 * A click with no press before it is not taken for a pick while another value is selected.
 *
 * @param select - What the select is called
 * @param option - What the value is called
 */
export function pickOption(select: string, option: string): void {
  fireEvent.click(screen.getByRole("combobox", { name: select }));

  const item = screen.getByRole("option", { name: option });

  fireEvent.pointerDown(item);
  fireEvent.mouseDown(item);
  fireEvent.pointerUp(item);
  fireEvent.mouseUp(item);
  fireEvent.click(item);
}
