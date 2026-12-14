// Storybook of Deck UI: the stories of stories/, and Deck UI from the library
// set that library-set.json pins. The preview head loads the set's token
// sheet; the preview imports `deck-ui/index.js`, which defines each element,
// and `deck-ui/` resolves to the set's Deck UI, which stays a module of the
// set's address and not of the build. The page has no background in the
// light theme, so a recording of a story (Sandshot) is the element alone on
// a transparent page; the dark theme paints its background.
import { readFileSync } from "node:fs";

const { set, origin } = JSON.parse(readFileSync(new URL("../library-set.json", import.meta.url), "utf8"));
const deckUi = `${origin}/set/${set}/deck-ui`;

export default {
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.js"],
  framework: { name: "@storybook/web-components-vite", options: {} },
  addons: ["@storybook/addon-docs"],
  core: { disableTelemetry: true },
  viteFinal: (config) => ({
    ...config,
    resolve: {
      ...config.resolve,
      alias: [...aliasEntries(config.resolve?.alias), { find: /^deck-ui\//, replacement: `${deckUi}/` }],
    },
  }),
  previewHead: (head) => `${head}
<link rel="stylesheet" href="${deckUi}/foundations/tokens.css">
<style>
  body { margin: 0; color: var(--foreground); font-family: var(--font-sans); }
  html[theme="dark"] body { background: var(--background); }
  .deck-story { padding: 1rem; }
</style>`,
};

// Vite's alias option is a list of { find, replacement } or an object of
// names to replacements.
function aliasEntries(alias) {
  if (alias === undefined) return [];
  if (Array.isArray(alias)) return alias;
  return Object.entries(alias).map(([find, replacement]) => ({ find, replacement }));
}
