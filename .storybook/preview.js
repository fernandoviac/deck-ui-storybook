// The selected theme is the `theme` attribute of the document's root
// element: Deck UI's tokens take the colour scheme of the nearest `theme`
// attribute, shadow trees included, so the page and the story share it.
// Each story renders in a padded frame, `.deck-story`. A story renders once
// Deck UI's index.js has loaded (`window.deckUiLoaded`, which the preview
// head starts), so the first frame shows the upgraded element; a story whose
// element index.js does not define fails.

export default {
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  globalTypes: {
    theme: {
      description: "Deck UI colour scheme",
      toolbar: { title: "Theme", icon: "contrast", items: ["light", "dark"], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: "light" },
  loaders: [
    async ({ component }) => {
      await window.deckUiLoaded;
      if (typeof component === "string" && customElements.get(component) === undefined) {
        throw new Error(`Deck UI's index.js of the pinned library set defines no <${component}>`);
      }
      return {};
    },
  ],
  decorators: [
    (story, context) => {
      document.documentElement.setAttribute("theme", context.globals.theme);
      const frame = document.createElement("div");
      frame.className = "deck-story";
      const content = story();
      if (!(content instanceof Node)) throw new TypeError(`The story ${context.id} rendered ${typeof content}, not a DOM node`);
      frame.append(content);
      return frame;
    },
  ],
};
