// Storybook of Deck UI: the stories of stories/, and Deck UI from the library
// set that library-set.json pins. The preview loads the set's token sheet and
// index.js, which defines each element. The page has no background in the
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
  previewHead: (head) => `${head}
<link rel="stylesheet" href="${deckUi}/foundations/tokens.css">
<script type="module">window.deckUiLoaded = import("${deckUi}/index.js");</script>
<style>
  body { margin: 0; color: var(--foreground); font-family: var(--font-sans); }
  html[theme="dark"] body { background: var(--background); }
  .deck-story { padding: 1rem; }
</style>`,
};
