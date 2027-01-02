import { EPawnTarget } from "@satd/pawn";
import { describe, expect, it } from "vitest";
import { parseScreen } from "../../src/core/screen.helper.ts";
import { writeScript } from "../../src/core/script.helper.ts";
import { BANK } from "../builders/screen.builder.ts";



const INIT = { target: EPawnTarget.OPEN_MP, name: "Bank", hasFunctions: true, hasNames: false };

describe("writeScript", () => {
  it("should write every TextDraw, and the functions a gamemode calls", () => {
    const { code, issues } = writeScript(parseScreen(BANK).document, INIT);

    expect(issues).toEqual([]);
    expect(code.match(/= TextDrawCreate\(/g)).toHaveLength(16);
    expect(code).toMatch(/\bShowBank\(/);
    expect(code).toMatch(/\bHideBank\(/);
    expect(writeScript(parseScreen(BANK).document, { ...INIT, hasFunctions: false }).code).not.toContain("ShowBank(");
  });

  it("should call nothing what the includes of a script have, and send no text a client cannot take", () => {
    const { code } = writeScript(parseScreen("print { text: \"Hi  \"; }\nempty { text: \"\"; }").document, INIT);

    expect(code).not.toMatch(/\bprint\b/);
    expect(code).toContain("\"Hi\"");
    expect(code).not.toContain("\"\"");
  });

  it("should write the colors of a palette by their names where that is asked for", () => {
    const { code } = writeScript(parseScreen("@palette Main { $gold: #F2C14E; }\na { text: \"x\"; color: $gold; }").document, { ...INIT, hasNames: true });

    expect(code).toMatch(/#define \w*GOLD\w*\s+\(?0xF2C14EFF/);
    expect(code).toMatch(/TextDrawColou?r\(a, \w*GOLD\w*\)/);
  });
});
