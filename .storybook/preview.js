// The selected theme is the `theme` attribute of the document's root
// element: Deck UI's tokens take the colour scheme of the nearest `theme`
// attribute, shadow trees included, so the page and the story share it.
// Each story renders in a padded frame, `.deck-story`. The preview imports
// Deck UI's index.js of the pinned set (main.js resolves `deck-ui/`), so its
// elements are defined before any story renders; a story whose element
// index.js does not define fails.
import "deck-ui/index.js";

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
    ({ component }) => {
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
