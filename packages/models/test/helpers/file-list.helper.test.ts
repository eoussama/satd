import { describe, expect, it } from "vitest";

import { parseFileList } from "../../src/helpers/file-list.helper.ts";
import { toText } from "../builders/bytes.builder.ts";



/**
 * @description
 * Read a list of files from its text
 *
 * @param text - The text of the list
 * @returns The files the list names, each as its kind and its path
 */
function read(text: string): Array<string> {
  return parseFileList(Uint8Array.from(toText(text))).files.map(file => `${file.kind} ${file.path}`);
}

describe("parseFileList", () => {
  it("should read the files a list names, each by the first word of its line", () => {
    const list = [
      "#",
      "# Load IDEs first, then the models and after that the IPLs",
      "#",
      "",
      "IMG DATA\\SCRIPT\\SCRIPT.IMG",
      "IDE DATA\\MAPS\\generic\\vegepart.IDE",
      "TEXDICTION MODELS\\MISC.TXD",
      "COLFILE 0 MODELS\\COLL\\WEAPONS.COL",
      "MODELFILE MODELS\\GENERIC\\WHEELS.DFF",
      "HIERFILE MODELS\\GENERIC\\AIR_VLO.DFF",
      "IPL DATA\\MAPS\\LA\\LAn.IPL",
    ].join("\r\n");

    expect(parseFileList(Uint8Array.from(toText(list)))).toEqual({
      files: [
        { kind: "IMG", path: "DATA\\SCRIPT\\SCRIPT.IMG" },
        { kind: "IDE", path: "DATA\\MAPS\\generic\\vegepart.IDE" },
        { kind: "TEXDICTION", path: "MODELS\\MISC.TXD" },
        { kind: "COLFILE", path: "MODELS\\COLL\\WEAPONS.COL" },
        { kind: "MODELFILE", path: "MODELS\\GENERIC\\WHEELS.DFF" },
        { kind: "HIERFILE", path: "MODELS\\GENERIC\\AIR_VLO.DFF" },
        { kind: "IPL", path: "DATA\\MAPS\\LA\\LAn.IPL" },
      ],
    });
  });

  it("should keep the files in the order of the lines, which is the order of the archives a model is looked for in", () => {
    expect(read("IMG SAMP\\CUSTOM.IMG\nIMG SAMP\\SAMP.IMG\nIMG MODELS\\GTA3.IMG\nIMG MODELS\\GTA_INT.IMG\n")).toEqual([
      "IMG SAMP\\CUSTOM.IMG",
      "IMG SAMP\\SAMP.IMG",
      "IMG MODELS\\GTA3.IMG",
      "IMG MODELS\\GTA_INT.IMG",
    ]);
  });

  it("should read nothing after a line that starts with EXIT", () => {
    expect(read("IDE a.ide\nEXIT\nIDE b.ide\n")).toEqual(["IDE a.ide"]);
    expect(read("IDE a.ide\n  EXITING now\nIDE b.ide\n")).toEqual(["IDE a.ide"]);
  });

  it("should skip a comment, an empty line and a line whose first word the game has no use for", () => {
    expect(read("# IDE a.ide\n\n   \nSPLASH loadsc2\nide b.ide\nXIDE c.ide\n#EXIT\nIDE d.ide\n")).toEqual(["IDE d.ide"]);
  });

  it("should take a path from the place the game takes it from, whatever stands between the word and the path", () => {
    expect(read("IDE,a.ide\nIDE\ta.ide\nIDEXa.ide\nIMGS x.img\n")).toEqual(["IDE a.ide", "IDE a.ide", "IDE a.ide", "IMG  x.img"]);
  });

  it("should step over the number of a collision file with its word", () => {
    expect(read("COLFILE 0 MODELS\\COLL\\PEDS.COL\nCOLFILE 5 a.col\n")).toEqual(["COLFILE MODELS\\COLL\\PEDS.COL", "COLFILE a.col"]);
  });

  it("should drop what ends a line: spaces, a carriage return, and what the game takes for either", () => {
    expect(read("IDE a.ide   \r\nIMG b.img\t\r\nIPL c.ipl,\n")).toEqual(["IDE a.ide", "IMG b.img", "IPL c.ipl"]);
  });

  it("should keep a path that has spaces in it", () => {
    expect(read("IDE DATA\\MY MAPS\\a b.ide\n")).toEqual(["IDE DATA\\MY MAPS\\a b.ide"]);
  });

  it("should leave out a line that names no file", () => {
    expect(read("IDE\nIMG \nCOLFILE 0\nIPL    \nIDE a.ide\n")).toEqual(["IDE a.ide"]);
  });

  it("should give no files for a list that names none", () => {
    expect(parseFileList(new Uint8Array(0))).toEqual({ files: [] });
    expect(read("# nothing\n")).toEqual([]);
  });
});
