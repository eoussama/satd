import dx from "@eoussama/dx";



export default dx({ react: true }, {
  // shadcn/ui components, copied from its registry: documented upstream
  files: ["apps/editor/src/components/ui/**"],
  rules: {
    "jsdoc/require-jsdoc": "off",
    "jsdoc/require-description": "off",
    "jsdoc/require-param": "off",
    "jsdoc/require-param-description": "off",
    "jsdoc/require-returns": "off",
  },
}, {
  // What the editor says: some languages ask for spaces that do not break, as French does before its marks
  files: ["packages/language/src/texts/**"],
  rules: {
    "no-irregular-whitespace": "off",
  },
});
