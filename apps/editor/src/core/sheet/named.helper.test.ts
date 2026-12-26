import { EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";

import { pasteOverName } from "./named.helper.ts";



/**
 * @description
 * Paste something at the end of the text of a document
 *
 * @param doc - The text
 * @param insert - What is pasted
 * @param userEvent - How it comes in, pasted unless given
 * @returns The text it makes, with where the caret is
 */
function paste(doc: string, insert: string, userEvent = "input.paste"): [string, number] {
  const state = EditorState.create({ doc, extensions: [pasteOverName] });
  const next = state.update({ changes: { from: doc.length, insert }, selection: { anchor: doc.length + insert.length }, userEvent }).state;

  return [next.doc.toString(), next.selection.main.head];
}

describe("a screen that is pasted into the text of a document that is only named", () => {
  it("should take the place of the name when it brings its own", () => {
    const screen = "@name \"Bank\";\n\ntitle { text: \"Bank\"; }\n";

    expect(paste("@name \"Untitled\";\n", screen)).toEqual([screen, screen.length]);
    expect(paste("@name \"a \\\" b\"", `// Two rows\n${screen}`)[0]).toBe(`// Two rows\n${screen}`);
  });

  it("should stay where it is pasted when it brings none, or when the document has more than a name", () => {
    expect(paste("@name \"Untitled\";\n", "title { }")[0]).toBe("@name \"Untitled\";\ntitle { }");
    expect(paste("@name \"A\";\na { }\n", "@name \"B\";")[0]).toBe("@name \"A\";\na { }\n@name \"B\";");
    expect(paste("", "@name \"B\";")[0]).toBe("@name \"B\";");
  });

  it("should not be taken for one that is typed", () => {
    expect(paste("@name \"A\";\n", "@name \"B\";", "input.type")[0]).toBe("@name \"A\";\n@name \"B\";");
  });
});
