# Deck UI Storybook

A complete [Storybook](https://storybook.js.org/) of
[Deck UI](https://cdn.urania-libs.com), the build-free web component
library: a story for each sample of each field of each element's contract,
with controls, generated documentation, light and dark themes, and the
interaction states that need a call (an open menu, a focused button). It
shows how a Storybook of plain custom elements is set up, and it is a test
project for Sandshot, which records each story and compares it with its
approved recording. Contact: [@fernandoviac](https://x.com/fernandoviac).

Deck UI comes from a published, digest-checked library set, so the stories
show exactly the released elements.

## What this repository owns

- The Storybook configuration (`.storybook/`) and the runtime of the
  generated stories (`stories/instance.js`).
- The story generator (`tools/`) and the generated stories
  (`stories/components/`).
- The pinned library set (`library-set.json`).

It does not own Deck UI: the elements, their contracts and their styles
belong to the Deck UI repository and its published library sets. A wrong
element or contract is a Deck UI bug.

## Run it

Node 24 and pnpm (through Corepack, which `packageManager` pins) run
Storybook; Deno runs the generator.

```sh
corepack pnpm install
corepack pnpm storybook          # http://127.0.0.1:6006
corepack pnpm build-storybook    # a static build in storybook-static/
```

## How the stories are made

Each Deck UI element has a Web Component contract: a JSON Schema of its
attributes, properties, slots, CSS properties and interaction states, with
samples of each field and conditionals between fields.
`tools/generate-stories.js` reads the contracts of the pinned library set,
checks each against the SHA-256 of the set's manifest, and writes one stories
file for each element with Sandom Component Properties, the library that
reads these contracts:

- **Default** is the element's default instance, with its content: the
  default slot and the properties filled with their first sample that has
  content. `tools/baselines.js` chooses the baseline of the elements whose
  default shows nothing: popups open with their trigger, and a timestamp
  shows a date.
- Each other sample of each field is one story that changes only that field
  from the default. When the contract's conditionals forbid that change
  alone, the story also changes the fewest other fields that make it valid
  (one, else two), and its name says so.
- An attribute is a Storybook control. The source of a story is the usage
  code of its instance.
- An interaction state runs in the story's play function: the calls that
  the contract declares, such as `focus({ focusVisible: true })`.
- A part element (a menu item, a tab) has no stories of its own: it shows in
  its parent element's stories (`PARTS` in `tools/generate-stories.js`).
- A field without samples, such as the live comparison state of
  `deck-frame-comparison`, stays at its default (`UNSAMPLED_FIELDS` in
  `tools/baselines.js`, each with its reason).
- A story renders once Deck UI's `index.js` has loaded, and fails when
  `index.js` does not define its element.

The stories files are generated outputs. Change the generator or the set,
then regenerate:

```sh
deno task generate         # writes stories/components/
deno task check-stories    # fails when a stories file differs from the set
```

The generator imports Sandom Component Properties and its programme
libraries (`json-schema`, `msgpack`, `sandscript`) through
`https://urania.blue/urania/libs/`, which `deno.json` maps to sibling
checkouts under `../`, as the
[local library import maps](../star-taker/docs/specifications/local-library-import-maps.md)
describe. Running Storybook needs none of them.

| Command | Permissions |
| --- | --- |
| `deno task generate` | network to `cdn.urania-libs.com`; read; write `stories/components` |
| `deno task check-stories` | network to `cdn.urania-libs.com`; read |
| `deno task test` | read |

## Sandshot

`.sandshot/config.json` makes the Storybook a Sandshot project. The light
theme leaves the page transparent, so each recording is the element alone
and the review page chooses its ground. Deck UI's files come from
`cdn.urania-libs.com`, which the config lists as a snapshot host.

## Verify

```sh
deno task test             # the story derivation
deno task check-stories    # the stories match the pinned set
corepack pnpm build-storybook
```

## Dependencies

This repository depends on Storybook 11 (`storybook`,
`@storybook/web-components-vite`, `@storybook/addon-docs`) and Vite: the
purpose of the repository is a Storybook. They run only in Node and only
for Storybook. The generator and the tests are plain JavaScript on Deno
without packages.

## Plans and records

Active plans are in `plans/`, observed defects in `plans/bugs/`, and
execution reports in `activity/reports/`.

## Star Taker

A member of the Star Taker programme: see the
[programme README](../star-taker/README.md),
[charter](../star-taker/PRINCIPLES.md),
[housekeeping rules](../star-taker/HOUSEKEEPING.md) and
[repository structure](../star-taker/REPOSITORY-STRUCTURE.md).

## License

Apache-2.0 (`LICENSE`).
