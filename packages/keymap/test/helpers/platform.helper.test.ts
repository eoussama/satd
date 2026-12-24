import { describe, expect, it } from "vitest";

import { EPlatform } from "../../src/enums/platform.enum.ts";
import { toPlatform } from "../../src/helpers/platform.helper.ts";



describe("toPlatform", () => {
  it("should know Apple's platforms by the names navigator.platform gives them", () => {
    for (const name of ["MacIntel", "MacPPC", "Macintosh", "iPhone", "iPad", "iPod", "iPhone Simulator"]) {
      expect(toPlatform(name)).toBe(EPlatform.APPLE);
    }
  });

  it("should know Apple's platforms by the names navigator.userAgentData.platform gives them", () => {
    expect(toPlatform("macOS")).toBe(EPlatform.APPLE);
    expect(toPlatform("iOS")).toBe(EPlatform.APPLE);
  });

  it("should know a name whatever its case", () => {
    expect(toPlatform("MACINTEL")).toBe(EPlatform.APPLE);
    expect(toPlatform("ipad")).toBe(EPlatform.APPLE);
  });

  it("should take every other platform for one of the others", () => {
    for (const name of ["Win32", "Windows", "Linux x86_64", "Linux armv8l", "Linux", "Android", "Chrome OS", "FreeBSD amd64"]) {
      expect(toPlatform(name)).toBe(EPlatform.OTHER);
    }
  });

  it("should not take a name for Apple's because one of Apple's is somewhere in it", () => {
    expect(toPlatform("Not a Mac")).toBe(EPlatform.OTHER);
    expect(toPlatform("Symbian iOS")).toBe(EPlatform.OTHER);
  });

  it("should take a name it is not given for one of the others", () => {
    expect(toPlatform("")).toBe(EPlatform.OTHER);
  });
});
