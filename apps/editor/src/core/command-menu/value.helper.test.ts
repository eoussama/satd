import { describe, expect, it } from "vitest";

import { isWrittenColor, readMenuColor, readNumbers, readSwitch } from "./value.helper.ts";



describe("the values typed in the command menu", () => {
  describe("numbers", () => {
    it.each<[string, number, Array<number>]>([
      ["320", 1, [320]],
      [" -12.5 ", 1, [-12.5]],
      ["0,3", 1, [0.3]],
      ["150%", 1, [150]],
      ["12.5 %", 1, [12.5]],
      ["264px", 1, [264]],
      ["0.3 1.5", 2, [0.3, 1.5]],
      ["0.3, 1.5", 2, [0.3, 1.5]],
      ["0,3 1,5", 2, [0.3, 1.5]],
      ["320,240", 2, [320, 240]],
      ["1920x1080", 2, [1920, 1080]],
      ["1920 × 1080", 2, [1920, 1080]],
      ["-15 0 -35", 3, [-15, 0, -35]],
      ["-15,0,-35", 3, [-15, 0, -35]],
    ])("should be read from %s", (text, count, numbers) => {
      expect(readNumbers(text, count)).toEqual(numbers);
    });

    it.each<[string, number]>([["", 1], ["abc", 1], ["320", 2], ["320 240", 1], ["320 x", 2], ["1 2 3", 2]])("should not be read from %s as %i", (text, count) => {
      expect(readNumbers(text, count)).toBeNull();
    });
  });

  it("should turn something on and off by the words people use", () => {
    expect(["on", "Yes", " true "].map(readSwitch)).toEqual([true, true, true]);
    expect(["off", "no", "FALSE"].map(readSwitch)).toEqual([false, false, false]);
    expect(readSwitch("maybe")).toBeNull();
  });

  it("should read a color as a field does, and by its name", () => {
    expect(readMenuColor("#F2C14E")).toBe(0xF2C14EFF);
    expect(readMenuColor("0xF2C14E80")).toBe(0xF2C14E80);
    expect(readMenuColor("Red")).toBe(0xFF0000FF);
    expect(readMenuColor("light blue")).toBe(readMenuColor("lightblue"));
    expect(readMenuColor("nothing")).toBeNull();
  });

  it("should tell what can only be a color from a number and a word", () => {
    expect(["#F00", "#ff0000", "0xFF0000FF"].map(isWrittenColor)).toEqual([true, true, true]);
    expect(["320", "red", "#", "#12345"].map(isWrittenColor)).toEqual([false, false, false, false]);
  });
});
