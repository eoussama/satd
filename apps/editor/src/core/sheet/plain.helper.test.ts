import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { commentsField } from "./field-state.helper.ts";
import { toPastedSheet, toTypedSheet } from "./plain.helper.ts";



/**
 * @description
 * Make the state of a field
 *
 * @param source - What it holds, with a bar for the caret
 * @returns The state
 */
function open(source: string): EditorState {
  return EditorState.create({ doc: source.replace("|", ""), selection: { anchor: source.indexOf("|") }, extensions: [commentsField] });
}

describe("what is meant by what is typed in the text of a document", () => {
  it("should be what a player reads in a text", () => {
    expect(toTypedSheet("\u2014", open("a { text: \"b|\"; }"))).toBe("--");
    expect(toTypedSheet("\u2019", open("/* a */ a { text: \"b|"))).toBe("'");
    expect(toTypedSheet("\u00A0", open("a { text: \"http://|"))).toBe(" ");
  });

  it("should be a minus for any dash that is in no text", () => {
    expect(toTypedSheet("\u2014", open("a { position: |"))).toBe("-");
    expect(toTypedSheet("\u2212", open("a { text: \"b\"; position: |"))).toBe("-");
    expect(toTypedSheet("\u00A0", open("a|"))).toBe(" ");
  });

  it("should be itself in a comment, but for its spaces, what does not show, and a letter in two pieces", () => {
    for (const comment of ["// a|", "a { } // \"b|", "/* a|", "/* a */ /* b| */", "/* a\nb|\nc */"]) {
      expect(toTypedSheet("\u00AB", open(comment))).toBe("\u00AB");
      expect(toTypedSheet("\u2014", open(comment))).toBe("\u2014");
      expect(toTypedSheet("\uFF0C", open(comment))).toBe("\uFF0C");
      expect(toTypedSheet("\u00A0", open(comment))).toBe(" ");
      expect(toTypedSheet("\u200B", open(comment))).toBe("");
      expect(toTypedSheet("e\u0301", open(comment))).toBe("\u00E9");
    }
  });

  it("should be the language of the text after a comment", () => {
    expect(toTypedSheet("\u201C", open("/* a */ a { text: |"))).toBe("\"");
    expect(toTypedSheet("\u201C", open("// a\na { text: |"))).toBe("\"");
    expect(toTypedSheet("\u201C", open("/* a\nb */ c { text: |"))).toBe("\"");
  });
});

describe("what is meant by what is pasted in the text of a document", () => {
  it("should be itself in a comment as far as that goes, and the language of the text after it", () => {
    expect(toPastedSheet("l\u2019\u00E9cran \u2014 \u201Cx\u201D\na\u00A0{ text: \u201Cy\u201D; }", open("// |"))).toBe("l\u2019\u00E9cran \u2014 \u201Cx\u201D\na { text: \"y\"; }");
    expect(toPastedSheet("\u201Cx\u201D", open("/* a\n| */"))).toBe("\u201Cx\u201D");
  });

  it("should be the code alone of the answer of a chat, unless it is pasted in a text or a comment", () => {
    const answer = "Here:\n```text\na { }\n```\nBye.";

    expect(toPastedSheet(answer, open("|"))).toBe("a { }\n");
    expect(toPastedSheet(answer, open("/* | */"))).toBe(answer);
    expect(toPastedSheet(answer, open("a { text: \"|\"; }"))).toBe(answer);
  });

  it("should have written out what a chat only says the kind of", () => {
    const button = "@group buy {\n  piece: button 1;\n  piece-place: 200 140 80 24;\n  piece-screen: 1920 1080;\n}\n";

    expect(toPastedSheet(`Here:\n\`\`\`text\n${button}\`\`\``, open("|"))).toContain("buy_label {");
    expect(toPastedSheet(button, open("// |"))).toBe(button);

    const beside = toPastedSheet(button.replace("1080;", "1080;\n  piece-settings: \"color\" $gold;"), open("$gold: #F2C14E;\nbuy_label { text: \"x\"; }\n@group shop { origin: 10 20;\n|\n}"));

    expect(beside).toContain("buy_label_2 {");
    expect(beside).toContain("color: #F2C14EFF;");
    expect(beside.trimEnd().endsWith("}")).toBe(true);
  });

  it("should stay in the text it is pasted in, and be whole rules anywhere else", () => {
    expect(toPastedSheet("say \u201Chi\u201D", open("a { text: \"|\"; }"))).toBe("say \\\"hi\\\"");
    expect(toPastedSheet("a\u00A0{ text: \u201Chi\u201D; }", open("|"))).toBe("a { text: \"hi\"; }");
  });
});
